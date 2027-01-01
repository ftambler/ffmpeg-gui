# 🎬 Video Trim Tool

A local media handling tool using:

- **Frontend:** React + Vite  
- **Backend:** Node.js + Express  
- **Processing:** FFmpeg  

---

## Overview

This application allows you to:

- Select multiple videos from a mounted input folder  
- Trim videos by start and end time  
- Concatenate multiple videos together
- Keep audio tracks separate or merge selected ones into one  
- Re-encode into supported output formats  
- Save processed videos to an output folder  
- Run everything locally inside Docker  

No file uploads are required. Files are processed directly from a mounted host directory.

---

## Frontend

- Trim and Concatenate videos  
- Re-encode into different format  

---

## Backend

The backend:

- Exposes REST API  
- Executes FFmpeg via `child_process`  
- Reads from mounted input directory  
- Uses temporary folder to work
- Writes to mounted output directory  

---

## Environment Variables

**Required:**

```env
INPUT_FOLDER=/video
TEMP_FOLDER=/tmp
OUTPUT_FOLDER=/video/Trimmed
````
**Dev Only:**

```env
VITE_API_URL=http://localhost:3000/api
```

---

##  Running

```bash
docker compose up --build
```

In `compose.yml`, replace `${HOST_INPUT_FOLDER}` and `${HOST_OUTPUT_FOLDER}` with your own folders, for example `/home/me/Videos:/video:ro`.

### GPU (optional)

You don't need this to use the app. Without a GPU, rendering uses the CPU.

> GPU support hasn't been fully tested yet. If something goes wrong, put the `#` back to use the CPU.

To use your GPU, remove the `#` from its line in `compose.yml`:

| Computer | Line | Setup needed first |
| --- | --- | --- |
| Windows, Docker Desktop (WSL 2) + NVIDIA | `gpus: all` | None |
| Linux, Docker Engine + NVIDIA | `gpus: all` | NVIDIA Container Toolkit, see below |
| Linux, Docker Engine + Intel or AMD | `devices: ["/dev/dri:/dev/dri"]` | None |
| Mac, or Docker Desktop on Linux | Not supported | |

NVIDIA cards need driver 530 or newer.

**Linux + NVIDIA, once per computer:** install the `nvidia-container-toolkit` package ([guide for each distro](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/latest/install-guide.html)), then run:

```bash
sudo nvidia-ctk runtime configure --runtime=docker
sudo systemctl restart docker
```

To see if the GPU is used, check the first lines of the log:

```bash
docker logs ffmpeg-gui
```

### Frontend

```
http://localhost:3000
```