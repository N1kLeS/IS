FROM payara/server-full:6.2025.11-jdk17

COPY --chown=payara:payara build/libs/IS1-1.0-SNAPSHOT.war /opt/payara/deployments/IS1.war
COPY --chown=payara:payara server/payara-resources.xml /opt/payara/config/payara-resources.xml
COPY --chown=payara:payara server/post-boot-commands.asadmin /opt/payara/config/post-boot-commands.asadmin

RUN mkdir -p /tmp/is1-jdbc \
    && cd /tmp/is1-jdbc \
    && jar xf /opt/payara/deployments/IS1.war WEB-INF/lib/postgresql-42.7.13.jar \
    && mv WEB-INF/lib/postgresql-42.7.13.jar /opt/payara/appserver/glassfish/domains/domain1/lib/
