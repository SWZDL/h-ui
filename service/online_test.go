package service

import "testing"

func TestMergeOnlineCountsUsesLargestProtocolCount(t *testing.T) {
	merged := map[string]int64{}
	mergeOnlineCounts(merged, map[string]int64{"alice": 2, "bob": 0})
	mergeOnlineCounts(merged, map[string]int64{"alice": 1, "bob": 3, "carol": 1})

	for username, want := range map[string]int64{"alice": 2, "bob": 3, "carol": 1} {
		if got := merged[username]; got != want {
			t.Errorf("merged[%q] = %d, want %d", username, got, want)
		}
	}
}

func TestCloneOnlineCountsIsIndependent(t *testing.T) {
	original := map[string]int64{"alice": 1}
	clone := cloneOnlineCounts(original)
	clone["alice"] = 2
	if original["alice"] != 1 {
		t.Fatal("clone mutated the source map")
	}
}

func TestSumOnlineDevices(t *testing.T) {
	if got := sumOnlineDevices(map[string]int64{"alice": 2, "bob": 3}); got != 5 {
		t.Fatalf("sumOnlineDevices = %d, want 5", got)
	}
}
