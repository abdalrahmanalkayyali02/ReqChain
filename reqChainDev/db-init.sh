#!/bin/bash
# Wait for SQL Server to start up
sleep 15s

/opt/mssql-tools/bin/sqlcmd -S sql-server -U sa -P $SA_PASSWORD -d master -Q "CREATE DATABASE ReqChain;"
/opt/mssql-tools/bin/sqlcmd -S sql-server -U sa -P $SA_PASSWORD -d master -Q "CREATE LOGIN reqchain WITH PASSWORD = 'StrongPass_2026!';"
/opt/mssql-tools/bin/sqlcmd -S sql-server -U sa -P $SA_PASSWORD -d ReqChain -Q "CREATE USER reqchain FOR LOGIN reqchain; ALTER ROLE db_owner ADD MEMBER reqchain;"
