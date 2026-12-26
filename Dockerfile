FROM eclipse-temurin:25-jre

WORKDIR /app

RUN groupadd --system civicfix && useradd --system --gid civicfix --no-create-home civicfix

COPY deploy/civicfix.jar /app/civicfix.jar

USER civicfix

ENV SPRING_PROFILES_ACTIVE=render
ENV JAVA_TOOL_OPTIONS="-Xms64m -Xmx256m -XX:MaxDirectMemorySize=32m -XX:ReservedCodeCacheSize=48m -XX:ActiveProcessorCount=2 -Djava.awt.headless=true"

EXPOSE 8081

ENTRYPOINT ["java","-jar","/app/civicfix.jar"]
