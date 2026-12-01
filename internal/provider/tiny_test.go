package provider

import (
	"encoding/json"
	"slices"
	"strings"
	"testing"
)

func TestTinyRejectsIntentGroupWrites(t *testing.T) {
	t.Setenv("XDG_CONFIG_HOME", t.TempDir())
	t.Setenv("MAGPIE_NO_ACCOUNTS", "1")
	if err := Save(Provider{ID: "fixture", Name: "Fixture", Chat: "http://127.0.0.1:1/v1", Key: "fixture", Models: []string{"model"}}); err != nil {
		t.Fatal(err)
	}
	for _, g := range []Group{
		{ID: "intent", Members: []string{"fixture/model"}, Rules: []Rule{{Use: "fixture/model", Intent: "code"}}},
		{ID: "classifier", Members: []string{"fixture/model"}, Classifier: "fixture/model"},
		{ID: "effort", Members: []string{"fixture/model"}, Effort: " Auto "},
		{ID: "prompt", Members: []string{"fixture/model"}, ClassifyPrompt: "classify this"},
		{ID: "fallback", Members: []string{"fixture/model"}, ClassifierMore: []string{"fixture/model"}},
	} {
		text, err := json.Marshal(SharedGroup{Magpie: ShareMark, Version: ShareVersion, Group: g})
		if err != nil {
			t.Fatal(err)
		}
		if _, err := ReadShared(string(text)); err == nil || !strings.Contains(err.Error(), "intent routing is not available") {
			t.Fatalf("import %s: %v", g.ID, err)
		}
		if err := SaveGroup(g); err == nil || !strings.Contains(err.Error(), "intent routing is not available") {
			t.Fatalf("%s: %v", g.ID, err)
		}
	}
	if err := SaveGroup(Group{ID: "ordinary", Members: []string{"fixture/model"}}); err != nil {
		t.Fatal(err)
	}
}

func TestTinyOfflineGroupPreviewAndRemap(t *testing.T) {
	t.Setenv("XDG_CONFIG_HOME", t.TempDir())
	t.Setenv("MAGPIE_NO_ACCOUNTS", "1")
	p := Provider{ID: "local", Name: "Local fixture", Chat: "http://127.0.0.1:1/v1", Key: "fixture-private-key", Models: []string{"sample"}}
	if err := Save(p); err != nil {
		t.Fatal(err)
	}
	shared, err := ReadShared(`{"magpie":"routing-group","version":1,"group":{"id":"portable","name":"Portable","members":["other/sample","absent/omit"]}}`)
	if err != nil {
		t.Fatal(err)
	}
	use := map[string]string{"other/sample": "local/sample", "absent/omit": ""}
	plan := PlanImport(shared, use, false)
	if len(plan.Members) != 2 || plan.Members[0].Here != "local/sample" || plan.Members[1].Here != "" || plan.Empty {
		t.Fatalf("preview: %+v", plan)
	}
	if _, _, ok := FindGroup("group/portable"); ok {
		t.Fatal("preview saved a group")
	}
	result, err := ImportShared(shared, use, false)
	if err != nil {
		t.Fatal(err)
	}
	exported, err := ShareGroup(result.ID)
	if err != nil {
		t.Fatal(err)
	}
	saved, err := ReadShared(exported)
	if err != nil || !slices.Equal(saved.Group.Members, []string{"local/sample"}) || strings.Contains(exported, p.Key) {
		t.Fatalf("exported remap: %+v, %v", saved.Group.Members, err)
	}
	if _, err := ReadShared("https://example.invalid/g/portable"); err == nil {
		t.Fatal("accepted a URL without group JSON")
	}
}
