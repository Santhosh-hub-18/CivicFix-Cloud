FROM maven:3.9-eclipse-temurin-25 AS build
WORKDIR /build
COPY backend/pom.xml ./pom.xml
COPY backend/src/main/java ./src/main/java
COPY backend/src/main/resources/application-render.properties ./src/main/resources/application-render.properties
COPY frontend/ ./src/main/resources/static/
RUN mvn -B -ntp -DskipTests package

FROM eclipse-temurin:25-jre
WORKDIR /app
RUN groupadd --system civicfix && useradd --system --gid civicfix --no-create-home civicfix
COPY --from=build /build/target/backend-0.0.1-SNAPSHOT.jar /app/civicfix.jar
USER civicfix
ENV SPRING_PROFILES_ACTIVE=render
ENV JAVA_TOOL_OPTIONS="-Xms64m -Xmx256m -XX:MaxDirectMemorySize=32m -XX:ReservedCodeCacheSize=48m -XX:ActiveProcessorCount=2 -Djava.awt.headless=true"
EXPOSE 8081
ENTRYPOINT ["java","-jar","/app/civicfix.jar"]
