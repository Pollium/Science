FROM ubuntu:24.04

ARG CODE_SERVER_VERSION=4.146.0
ARG UID=1000
ARG GID=1000

ENV DEBIAN_FRONTEND=noninteractive \
    LANG=C.UTF-8 \
    SHELL=/bin/bash

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        ca-certificates curl git sudo build-essential \
        python3 python3-venv python3-pip pipx \
        latexmk texlive-latex-recommended texlive-latex-extra texlive-fonts-recommended texlive-science texlive-publishers lmodern poppler-utils \
        less nano htop unzip jq \
    && rm -rf /var/lib/apt/lists/*

RUN curl -fsSL -o /tmp/code-server.deb \
        "https://github.com/coder/code-server/releases/download/v${CODE_SERVER_VERSION}/code-server_${CODE_SERVER_VERSION}_$(dpkg --print-architecture).deb" \
    && apt-get install -y /tmp/code-server.deb \
    && rm /tmp/code-server.deb

RUN userdel --remove ubuntu \
    && groupadd --gid ${GID} scientist \
    && useradd --create-home --shell /bin/bash --uid ${UID} --gid ${GID} scientist \
    && echo 'scientist ALL=(ALL) NOPASSWD:ALL' > /etc/sudoers.d/scientist \
    && mkdir -p /workspace \
    && chown scientist:scientist /workspace

COPY settings.json /home/scientist/.local/share/code-server/User/settings.json
RUN chown -R scientist:scientist /home/scientist/.local

USER scientist
WORKDIR /workspace

RUN code-server --install-extension James-Yu.latex-workshop \
    && code-server --install-extension ms-python.python

EXPOSE 8443

CMD ["code-server", "--bind-addr", "127.0.0.1:8443", "--auth", "none", "--disable-telemetry", "--disable-update-check", "--disable-workspace-trust", "/workspace"]
