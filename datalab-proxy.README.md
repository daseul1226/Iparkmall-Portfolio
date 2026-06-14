# Naver DataLab Live 연동 실행법

이 포트폴리오는 정적 HTML로도 열리지만, 실제 네이버 데이터랩 검색어 트렌드 API를 반영하려면 로컬 프록시를 실행해야 합니다.

브라우저에 `Client Secret`을 직접 넣으면 보안상 위험하므로, `datalab-proxy.js`가 대신 네이버 API를 호출합니다.

## 1. 네이버 개발자센터에서 API 키 준비

- 애플리케이션 API 권한: `데이터랩(검색어트렌드)`
- 필요한 값: `Client ID`, `Client Secret`

## 2. PowerShell에서 실행

```powershell
$env:NAVER_CLIENT_ID="발급받은_Client_ID"
$env:NAVER_CLIENT_SECRET="발급받은_Client_Secret"
node .\datalab-proxy.js
```

서버가 실행되면 아래 주소로 접속합니다.

```text
http://127.0.0.1:8788/index.html
```

## 반영 방식

- `script.js`가 `/api/datalab` 응답을 읽습니다.
- `datalab-proxy.js`가 최근 30일 검색어 트렌드를 요청합니다.
- 응답의 `ratio`는 네이버 데이터랩의 상대 검색 관심도입니다. 절대 검색량이 아닙니다.
- 화면의 `Trend Score`는 최근 관심도와 7일 평균 대비 상승폭을 조합한 포트폴리오용 점수입니다.
