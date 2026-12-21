#!/bin/sh
set -eu

# Generate ephemeral host keys per container boot so no keys are baked into images.
if [ ! -f /etc/ssh/ssh_host_ed25519_key ]; then
  ssh-keygen -t ed25519 -f /etc/ssh/ssh_host_ed25519_key -N "" >/dev/null
fi

if [ -f /run/secrets/sandbox_pubkey ]; then
  cp /run/secrets/sandbox_pubkey /home/tiphys/.ssh/authorized_keys
  chown 1001:1001 /home/tiphys/.ssh/authorized_keys
  chmod 0600 /home/tiphys/.ssh/authorized_keys
fi

# sshd requires root to drop privileges cleanly per authenticated session.
exec /usr/sbin/sshd -D -e -f /etc/ssh/sshd_config
