package service

import (
	"errors"
	"fmt"
	"sync"
	"time"
)

const (
	onlineSnapshotTTL       = 5 * time.Second
	onlineSourceGracePeriod = 60 * time.Second
)

var (
	onlineSnapshotMutex sync.Mutex
	onlineSnapshot      map[string]int64
	onlineSnapshotAt    time.Time

	lastHysteria2Online   map[string]int64
	lastHysteria2OnlineAt time.Time
	lastVlessOnline       map[string]int64
	lastVlessOnlineAt     time.Time
)

// AccountOnlineUsers merges Hysteria2 sessions and Xray source IPs into the
// device count shown by the panel. A successful protocol snapshot is cached so
// multiple dashboard/account requests do not spawn duplicate Xray commands. If
// one protocol API briefly fails, its last successful snapshot is reused for a
// short grace period instead of incorrectly marking every user offline.
func AccountOnlineUsers() (map[string]int64, error) {
	onlineSnapshotMutex.Lock()
	defer onlineSnapshotMutex.Unlock()

	now := time.Now()
	if !onlineSnapshotAt.IsZero() && now.Sub(onlineSnapshotAt) < onlineSnapshotTTL {
		return cloneOnlineCounts(onlineSnapshot), nil
	}

	type sourceResult struct {
		name  string
		users map[string]int64
		err   error
	}
	results := make(chan sourceResult, 2)
	go func() {
		users, err := Hysteria2Online()
		results <- sourceResult{name: "hysteria2", users: users, err: err}
	}()
	go func() {
		users, err := VlessOnline()
		results <- sourceResult{name: "vless", users: users, err: err}
	}()

	merged := map[string]int64{}
	var errs []error
	for i := 0; i < 2; i++ {
		result := <-results
		switch result.name {
		case "hysteria2":
			if result.err == nil {
				lastHysteria2Online = cloneOnlineCounts(result.users)
				lastHysteria2OnlineAt = now
			} else if now.Sub(lastHysteria2OnlineAt) > onlineSourceGracePeriod {
				errs = append(errs, fmt.Errorf("hysteria2 online: %w", result.err))
				result.users = nil
			} else {
				result.users = lastHysteria2Online
			}
		case "vless":
			if result.err == nil {
				lastVlessOnline = cloneOnlineCounts(result.users)
				lastVlessOnlineAt = now
			} else if now.Sub(lastVlessOnlineAt) > onlineSourceGracePeriod {
				errs = append(errs, fmt.Errorf("vless online: %w", result.err))
				result.users = nil
			} else {
				result.users = lastVlessOnline
			}
		}
		mergeOnlineCounts(merged, result.users)
	}

	onlineSnapshot = cloneOnlineCounts(merged)
	onlineSnapshotAt = now
	return merged, errors.Join(errs...)
}

func mergeOnlineCounts(destination map[string]int64, source map[string]int64) {
	for username, devices := range source {
		if devices > destination[username] {
			destination[username] = devices
		}
	}
}

func cloneOnlineCounts(source map[string]int64) map[string]int64 {
	clone := make(map[string]int64, len(source))
	for username, devices := range source {
		clone[username] = devices
	}
	return clone
}
