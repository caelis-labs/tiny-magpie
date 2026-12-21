package provider

import "strings"

const maxGoogleImport = 200

// ImportedAccount describes one account considered by an account import.
// Provider-specific importers may add their own validation and plan details.
type ImportedAccount struct {
	User   string `json:"user"`
	Status string `json:"status"`
	Plan   string `json:"plan,omitempty"`
	Error  string `json:"error,omitempty"`
	File   int    `json:"file,omitempty"`
}

// jsonStr returns the first non-empty string value under the supplied keys.
// It is shared by the generic account import formats.
func jsonStr(x map[string]any, keys ...string) string {
	for _, k := range keys {
		if s, ok := x[k].(string); ok && strings.TrimSpace(s) != "" {
			return strings.TrimSpace(s)
		}
	}
	return ""
}
