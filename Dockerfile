# Stage 1: Build the Android APK using JDK 21 + Android SDK Command-Line Tools
FROM eclipse-temurin:21-jdk-jammy AS builder

ENV ANDROID_HOME=/opt/android-sdk \
    ANDROID_SDK_ROOT=/opt/android-sdk \
    GRADLE_USER_HOME=/root/.gradle \
    DEBIAN_FRONTEND=noninteractive

ENV PATH="${PATH}:${ANDROID_HOME}/cmdline-tools/latest/bin:${ANDROID_HOME}/platform-tools"

RUN apt-get update && apt-get install -y --no-install-recommends \
      ca-certificates \
      curl \
      unzip \
      libstdc++6 \
      zlib1g \
    && rm -rf /var/lib/apt/lists/*

# Install Android SDK command-line tools and accept licenses
RUN mkdir -p "${ANDROID_HOME}/cmdline-tools" \
    && curl -fsSL "https://dl.google.com/android/repository/commandlinetools-linux_latest.zip" -o /tmp/cmdline-tools.zip \
    && unzip -q /tmp/cmdline-tools.zip -d "${ANDROID_HOME}/cmdline-tools" \
    && mv "${ANDROID_HOME}/cmdline-tools/cmdline-tools" "${ANDROID_HOME}/cmdline-tools/latest" \
    && rm -f /tmp/cmdline-tools.zip \
    && yes | sdkmanager --licenses > /dev/null \
    && sdkmanager --install "platform-tools"

WORKDIR /workspace

# Copy project files (see .dockerignore for excluded secrets/caches)
COPY . .

# Ensure gradlew is executable and debug.keystore exists for debugConfig signing
RUN chmod +x ./gradlew \
    && if [ ! -f debug.keystore ]; then \
         if [ -f debug.keystore.base64 ]; then \
           base64 -d debug.keystore.base64 > debug.keystore; \
         else \
           keytool -genkeypair -v -keystore debug.keystore \
             -storepass android -alias androiddebugkey -keypass android \
             -keyalg RSA -keysize 2048 -validity 10000 \
             -dname "CN=Android Debug,O=Android,C=US"; \
         fi; \
       fi

# Build the debug APK (AGP will auto-install compileSdk platform/build-tools if needed)
RUN ./gradlew :app:assembleDebug --no-daemon --stacktrace

# Stage 2: Minimal artifact-only stage for CI extraction:
#   docker build --target apk-export --output type=local,dest=./out .
FROM scratch AS apk-export
COPY --from=builder /workspace/app/build/outputs/apk/debug/app-debug.apk /app-debug.apk

# Stage 3: Lightweight runtime container serving the ASCO Portal website + APK download
FROM python:3.12-alpine AS runtime

WORKDIR /srv
COPY web/ /srv/
COPY --from=builder /workspace/app/build/outputs/apk/debug/app-debug.apk /srv/asco-portal-debug.apk

ENV PORT=8080
EXPOSE 8080

CMD ["sh", "-c", "python3 -m http.server ${PORT:-8080} --bind 0.0.0.0 --directory /srv"]
