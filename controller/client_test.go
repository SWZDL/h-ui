package controller

import (
	"testing"

	"h-ui/model/constant"
)

func TestClientTypeFromUserAgent(t *testing.T) {
	tests := []struct {
		name      string
		userAgent string
		want      string
	}{
		{name: "loon", userAgent: "Loon/747 CFNetwork/3826 Darwin/24.6.0", want: constant.Loon},
		{name: "flclash-windows", userAgent: "FlClash/v0.9.5 clash-verge Platform/windows", want: constant.Clash},
		{name: "flclash-macos", userAgent: "FlClash/v0.9.5 clash-verge Platform/macos", want: constant.Clash},
		{name: "flclash-android", userAgent: "FlClash/v0.9.5 clash-verge Platform/android", want: constant.Clash},
		{name: "mihomo", userAgent: "mihomo/1.19.34", want: constant.Clash},
		{name: "shadowrocket", userAgent: "Shadowrocket/2375", want: constant.Shadowrocket},
		{name: "v2rayn", userAgent: "v2rayN/7.0", want: constant.V2rayN},
		{name: "nekobox", userAgent: "NekoBox/1.3", want: constant.NekoBox},
		{name: "empty-defaults-to-clash", userAgent: "", want: constant.Clash},
	}
	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			if got := clientTypeFromUserAgent(test.userAgent); got != test.want {
				t.Fatalf("clientTypeFromUserAgent(%q) = %q, want %q", test.userAgent, got, test.want)
			}
		})
	}
}

func TestVlessClientTypeFromUserAgent(t *testing.T) {
	tests := []struct {
		userAgent string
		want      string
	}{
		{userAgent: "Loon/747", want: constant.Loon},
		{userAgent: "FlClash/v0.9.5 clash-verge Platform/android", want: constant.Clash},
		{userAgent: "v2rayN/7.0", want: ""},
		{userAgent: "Shadowrocket/2375", want: ""},
	}
	for _, test := range tests {
		if got := vlessClientTypeFromUserAgent(test.userAgent); got != test.want {
			t.Errorf("vlessClientTypeFromUserAgent(%q) = %q, want %q", test.userAgent, got, test.want)
		}
	}
}
