FROM golang:1.26-alpine AS build

WORKDIR /src

COPY go.mod go.sum ./
COPY third_party ./third_party
RUN go mod download

COPY . .

ARG VERSION=dev
RUN CGO_ENABLED=0 go build -tags nogui,grpcnotrace -trimpath \
      -ldflags "-s -w -X main.version=${VERSION}" -o /out/tiny-magpie . \
    && mkdir -p /config/home /config/cache /config/data /config/state

# Debian, not distroless: a subscription's CLI is installed with its
# vendor's `curl … | bash` (Cursor, Devin, Grok Build), and the CLI it
# installs is a glibc binary that needs a full system's loader and
# libraries. distroless with a copied curl ran the installer, but Cursor's
# cursor-agent then failed with "cannot execute: required file not found".
# Debian has the glibc, libgcc and libstdc++ the plugins' Bun needs too,
# and bash for a NAS panel's terminal. Debian 13, not 12: an npm package's
# own binary built on a newer system needs glibc 2.38 or later, and Debian
# 12's 2.36 crashed an MCP server's Rust binary at once (Passings_z on X,
# "GLIBC_2.38 not found"); 13 has 2.41. nonroot keeps distroless's uid 65532,
# so a volume made by an older image stays writable.
FROM debian:13-slim

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates curl \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd -g 65532 nonroot \
    && useradd -u 65532 -g nonroot -d /config/home -s /bin/bash nonroot

COPY --from=build /out/tiny-magpie /tiny-magpie
# Keep Tiny on PATH for account maintenance in the container terminal.
RUN ln -s /tiny-magpie /usr/local/bin/tiny-magpie
USER nonroot
COPY --from=build --chown=65532:65532 /config /config

# Everything magpie and the sign-ins it manages write goes into the volume:
# its own files (/config/tiny-magpie), sign-ins kept where an agent keeps them
# (~/.codex, ~/.claude…, under HOME), and the cache holding Bun and the
# model catalog. magpie makes the folders a volume from an older image
# lacks.
ENV HOME=/config/home \
    XDG_CONFIG_HOME=/config \
    XDG_CACHE_HOME=/config/cache \
    XDG_DATA_HOME=/config/data \
    XDG_STATE_HOME=/config/state \
    MAGPIE_ADDR=0.0.0.0:3425

VOLUME /config

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD ["/tiny-magpie", "healthcheck"]

EXPOSE 3425 3430

ENTRYPOINT ["/tiny-magpie"]
CMD ["serve"]
