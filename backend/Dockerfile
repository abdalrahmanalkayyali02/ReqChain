FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY ["ReqChain.API/ReqChain.API.csproj", "ReqChain.API/"]
COPY ["ReqChain.Application/ReqChain.Application.csproj", "ReqChain.Application/"]
COPY ["ReqChain.Domain/ReqChain.Domain.csproj", "ReqChain.Domain/"]
COPY ["ReqChain.Infrastructure/ReqChain.Infrastructure.csproj", "ReqChain.Infrastructure/"]
RUN dotnet restore "ReqChain.API/ReqChain.API.csproj"
COPY . .
WORKDIR "/src/ReqChain.API"
RUN dotnet build "ReqChain.API.csproj" -c Release -o /app/build

FROM build AS publish
RUN dotnet publish "ReqChain.API.csproj" -c Release -o /app/publish

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app
COPY --from=publish /app/publish .
ENTRYPOINT ["dotnet", "ReqChain.API.dll"]
