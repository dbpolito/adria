# Build the native executable with `make web` on Linux before packaging.
FROM ubuntu:26.04
RUN apt-get update && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
    ca-certificates libgtk-3-0t64 libwayland-client0 libxkbcommon0 libxcb-randr0 \
    libharfbuzz0b libfontconfig1 libfreetype6 fonts-dejavu-core libvulkan1 \
    && rm -rf /var/lib/apt/lists/* \
    && install -d -o 1000 -g 1000 -m 0700 /data
COPY .linux/lib/libwgpu_native.so /usr/local/lib/
COPY adria /usr/local/bin/adria
ENV HOME=/data LD_LIBRARY_PATH=/usr/local/lib
USER 1000:1000
WORKDIR /data
RUN adria guide notifications >/dev/null
ENTRYPOINT ["adria","serve","--workspace","/data/workspace"]
