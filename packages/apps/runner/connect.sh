#!/bin/sh
set -eu

SITE="${SCIENCE_SITE:-https://science.pollium.io}"
API="${SCIENCE_API:-https://server.science.pollium.io}"
TOKEN="${1:-${SCIENCE_TOKEN:-}}"
NODE_MAJOR=22
SERVICE=science-runner

say(){ printf 'science: %s\n' "$*"; }
fail(){ printf 'science: %s\n' "$*" >&2; exit 1; }
has(){ command -v "$1" >/dev/null 2>&1; }

[ -n "$TOKEN" ] || fail "no token given. Copy the command from the Clusters page, which ends with the token: curl -fsSL $SITE/connect | sh -s -- <token>"
has curl || fail 'curl is needed and is not installed.'
has tar || fail 'tar is needed and is not installed.'

case "$(uname -s)" in
    Linux) OS=linux ;;
    Darwin) OS=darwin ;;
    *) fail "this script runs on Linux and macOS, and this machine is $(uname -s)." ;;
esac
case "$(uname -m)" in
    x86_64|amd64) ARCH=x64 ;;
    aarch64|arm64) ARCH=arm64 ;;
    *) fail "Node has no build for $(uname -m)." ;;
esac

USER_NAME="$(id -un)"
if [ "$(id -u)" -eq 0 ]; then
    IS_ROOT=1
    DIR=/opt/science-runner
else
    IS_ROOT=0
    DIR="${XDG_DATA_HOME:-$HOME/.local/share}/science-runner"
fi
WORKSPACES="${SCIENCE_ROOT:-$HOME/science}"
mkdir -p "$DIR" "$WORKSPACES"

as_root(){
    if [ "$IS_ROOT" -eq 1 ]; then "$@"
    elif has sudo; then sudo "$@"
    else fail "this step needs root and sudo is not installed: $*"
    fi
}

sha256(){
    if has sha256sum; then sha256sum "$1" | cut -d' ' -f1
    else shasum -a 256 "$1" | cut -d' ' -f1
    fi
}

distro(){
    (. /etc/os-release 2>/dev/null && printf '%s' "${ID:-}") || true
}

install_docker(){
    case "$(distro)" in
        amzn)
            if has dnf; then as_root dnf install -y docker
            elif has amazon-linux-extras; then as_root amazon-linux-extras install -y docker
            else as_root yum install -y docker
            fi
            ;;
        *) curl -fsSL https://get.docker.com | as_root sh ;;
    esac
}

node_is_recent(){
    [ -x "$1" ] && [ "$("$1" -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)" -ge "$NODE_MAJOR" ]
}

install_node(){
    index="https://nodejs.org/dist/latest-v$NODE_MAJOR.x"
    name="$(curl -fsSL "$index/SHASUMS256.txt" | awk -v want="$OS-$ARCH.tar.gz" '$2 ~ want"$" {print $2; exit}')"
    [ -n "$name" ] || fail "nodejs.org lists no Node $NODE_MAJOR for $OS-$ARCH."
    expected="$(curl -fsSL "$index/SHASUMS256.txt" | awk -v want="$name" '$2 == want {print $1}')"
    archive="$DIR/$name"
    say "installing $name in $DIR/node"
    curl -fsSL "$index/$name" -o "$archive"
    [ "$(sha256 "$archive")" = "$expected" ] || { rm -f "$archive"; fail "the Node download does not match its checksum."; }
    rm -rf "$DIR/node"
    mkdir -p "$DIR/node"
    tar -xzf "$archive" -C "$DIR/node" --strip-components=1
    rm -f "$archive"
}

NODE="$(command -v node 2>/dev/null || true)"
if [ -z "$NODE" ] || ! node_is_recent "$NODE"; then
    NODE="$DIR/node/bin/node"
    node_is_recent "$NODE" || install_node
fi

DOCKER_FRESH=0
if has docker && docker info >/dev/null 2>&1; then
    say 'using Docker'
elif has podman && podman info >/dev/null 2>&1; then
    say 'using Podman'
elif has docker; then
    fail "Docker is installed but $USER_NAME cannot use it. Run sudo usermod -aG docker $USER_NAME, sign in again and run this command once more with a new token."
elif [ "$OS" = darwin ]; then
    fail 'install Docker Desktop or Podman, start it, and run this command again.'
else
    say 'installing Docker'
    install_docker
    if [ "$IS_ROOT" -eq 0 ]; then
        as_root usermod -aG docker "$USER_NAME"
        DOCKER_FRESH=1
    fi
    as_root sh -c 'systemctl enable --now docker 2>/dev/null || service docker start 2>/dev/null || true'
fi

say 'downloading the runner'
curl -fsSL "$SITE/runner/cli.js" -o "$DIR/cli.js.new"
mv "$DIR/cli.js.new" "$DIR/cli.js"

say 'connecting this machine'
"$NODE" "$DIR/cli.js" connect --api "$API" --token "$TOKEN" --root "$WORKSPACES" --no-start

NODE_DIR="$(dirname "$NODE")"
RUN="$NODE $DIR/cli.js run --root $WORKSPACES"
LOG="$DIR/runner.log"

unit(){
    cat <<EOF
[Unit]
Description=Science runner
After=network-online.target docker.service
Wants=network-online.target

[Service]
Type=simple
$1
Environment=PATH=$NODE_DIR:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
ExecStart=$RUN
Restart=always
RestartSec=10
Nice=10

[Install]
WantedBy=$2
EOF
}

system_service(){
    unit "$1" multi-user.target | as_root tee "/etc/systemd/system/$SERVICE.service" >/dev/null
    as_root systemctl daemon-reload
    as_root systemctl enable "$SERVICE" >/dev/null 2>&1
    as_root systemctl restart "$SERVICE"
    say "the runner runs as the system service $SERVICE. See it with: systemctl status $SERVICE"
}

user_service(){
    mkdir -p "$HOME/.config/systemd/user"
    unit '' default.target > "$HOME/.config/systemd/user/$SERVICE.service"
    systemctl --user daemon-reload 2>/dev/null || return 1
    systemctl --user enable "$SERVICE" >/dev/null 2>&1 || return 1
    systemctl --user restart "$SERVICE" || return 1
    loginctl enable-linger "$USER_NAME" 2>/dev/null || say "the runner stops when $USER_NAME signs out. Keep it running with: sudo loginctl enable-linger $USER_NAME"
    say "the runner runs as the user service $SERVICE. See it with: systemctl --user status $SERVICE"
}

launch_agent(){
    plist="$HOME/Library/LaunchAgents/io.pollium.$SERVICE.plist"
    mkdir -p "$HOME/Library/LaunchAgents"
    cat > "$plist" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key><string>io.pollium.$SERVICE</string>
    <key>ProgramArguments</key>
    <array>
        <string>$NODE</string>
        <string>$DIR/cli.js</string>
        <string>run</string>
        <string>--root</string>
        <string>$WORKSPACES</string>
    </array>
    <key>EnvironmentVariables</key>
    <dict><key>PATH</key><string>$NODE_DIR:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin</string></dict>
    <key>RunAtLoad</key><true/>
    <key>KeepAlive</key><true/>
    <key>StandardOutPath</key><string>$LOG</string>
    <key>StandardErrorPath</key><string>$LOG</string>
</dict>
</plist>
EOF
    launchctl bootout "gui/$(id -u)" "$plist" 2>/dev/null || true
    launchctl bootstrap "gui/$(id -u)" "$plist"
    say "the runner runs as the launch agent io.pollium.$SERVICE, and it writes to $LOG"
}

in_background(){
    pkill -f "$DIR/cli.js run" 2>/dev/null || true
    nohup $RUN >> "$LOG" 2>&1 &
    say "this machine has no service manager, so the runner runs in the background until the machine restarts, and it writes to $LOG. Start it again with: $RUN"
}

if [ "$OS" = darwin ]; then
    launch_agent
elif has systemctl && [ -d /run/systemd/system ]; then
    if [ "$IS_ROOT" -eq 1 ]; then system_service ''
    elif [ "$DOCKER_FRESH" -eq 1 ]; then system_service "User=$USER_NAME"
    else user_service || in_background
    fi
else
    in_background
fi

say 'done. The machine appears on the Clusters page within a few seconds.'
