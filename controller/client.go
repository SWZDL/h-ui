package controller

import (
	"strings"

	"h-ui/model/constant"
)

// clientTypeFromUserAgent selects the subscription format a client expects.
// Unknown clients receive mihomo-compatible YAML, which is also what FlClash
// and the other Clash-family apps consume.
func clientTypeFromUserAgent(raw string) string {
	userAgent := strings.ToLower(strings.TrimSpace(raw))
	switch {
	case strings.Contains(userAgent, constant.Loon):
		return constant.Loon
	case strings.Contains(userAgent, constant.Shadowrocket):
		return constant.Shadowrocket
	case isClashLikeUserAgent(userAgent):
		return constant.Clash
	case strings.Contains(userAgent, constant.V2rayN):
		return constant.V2rayN
	case strings.Contains(userAgent, constant.NekoBox):
		return constant.NekoBox
	default:
		return constant.Clash
	}
}

func isClashLikeUserAgent(userAgent string) bool {
	for _, marker := range []string{
		constant.Clash,
		"flclash",
		"clash-verge",
		"clash.meta",
		"clashmeta",
		"mihomo",
	} {
		if strings.Contains(userAgent, marker) {
			return true
		}
	}
	return false
}

// vlessClientTypeFromUserAgent keeps the VLESS-only endpoint's legacy
// behaviour: Loon and Clash-family clients get structured profiles, while
// every other client gets the standard Base64 URI list.
func vlessClientTypeFromUserAgent(raw string) string {
	clientType := clientTypeFromUserAgent(raw)
	if clientType == constant.Loon || clientType == constant.Clash {
		return clientType
	}
	return ""
}
