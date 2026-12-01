# ---------- build stage: compile the app into a jar ----------
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
COPY src ./src
RUN mvn -B -DskipTests package

# ---------- run stage: a small Java runtime with just the jar ----------
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
# Run as a normal user, not root. Uploads are written under /app/uploads.
RUN useradd --system --no-create-home appuser \
    && mkdir -p /app/uploads \
    && chown -R appuser /app
USER appuser
EXPOSE 10000
# A free Render instance has 512 MB of memory: cap the Java heap and use Manila time.
ENV JAVA_TOOL_OPTIONS="-Xmx320m -XX:+UseSerialGC -Duser.timezone=Asia/Manila"
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
