# 🏃‍♂️ Strive

## 🎯 Context & Objective

Design a mobile application for tracking sports activities, focused on:

- GPS tracking (running, walking, cycling, hiking, etc.)
- Route visualization on a map
- Personal statistics (distance, duration, average speed or pace)
- Local data persistence
- Background operation (screen off / app running in background)

## 🧩 Functional Scope (MVP)

### 🔐 Authentication

- Account creation (name, email, password)
- Login / logout
- Persistent session when reopening the application

### ▶️ Activity Tracking

- Start / pause / resume / stop an activity
- GPS point collection (latitude, longitude, accuracy, timestamp, speed when available)
- Real-time calculations (cumulative distance, elapsed duration, average speed or pace)
- Automatic activity saving when recording ends

### 🗺️ Map & Activity Details

- Display the GPS route of an activity on a map
- Show activity information (distance, duration, average speed or pace, date and time)

### 📚 History & Global Statistics

- List of recorded activities
- Aggregated statistics (total distance, total time, total number of activities, overall average speed)

### 👤 Profile / Settings

- Edit personal information (name, email, optional profile photo)
- Dedicated button to manage application permissions (location access, notifications, background execution)

## 🔄 Background Requirements

- GPS tracking must continue when the screen is turned off or the user switches to another application

## 📐 Data Quality

- Target sampling interval: every 1–3 seconds while moving, every 5–10 seconds while paused
- Minimum distance threshold between two recorded points: 5–10 meters to reduce GPS noise and inaccuracies

## 🧱 Architecture & Navigation

### 📱 Required Screens

- **Home / History** | List of activities + Global statistics

- **Recording** | Real-time GPS tracking (Start / Pause / Stop controls)

- **Activity Details** | Map view + Metrics

- **Profile / Settings** | User information + Permission management

All data must be stored locally (local database or equivalent persistence solution).

Synchronization with a remote server is optional and not required for this project.

## 🎨 UX Constraints

- Clear onboarding explaining why permissions are required and how location data is used
- Visible indicators during tracking (timer, distance, speed or pace)
- Clear status indication (activity in progress, paused, completed)
