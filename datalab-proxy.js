const http = require("http");
const https = require("https");
const fs = require("fs");
const path = require("path");

const PORT = Number(process.env.PORT || 8788);
const ROOT = __dirname;
const NAVER_ENDPOINT = "https://openapi.naver.com/v1/datalab/search";

const IP_GROUPS = [
  {
    id: "pokemon-card",
    groupName: "포켓몬 카드",
    keywords: ["포켓몬카드", "포켓몬 카드", "포켓몬 팝업", "포켓몬 굿즈"],
    actionCopy: "오픈런·카드팩·대회 수요를 반영한 고관여 IP",
  },
  {
    id: "chiikawa",
    groupName: "치이카와",
    keywords: ["치이카와", "치이카와 팝업", "치이카와 굿즈"],
    actionCopy: "굿즈 구매와 인증 욕구가 강한 2030 타깃 IP",
  },
  {
    id: "crayon-shinchan",
    groupName: "짱구는 못말려",
    keywords: ["짱구", "짱구는 못말려", "짱구 팝업", "짱구 굿즈"],
    actionCopy: "가족·성인 팬덤을 동시에 흡수하는 스테디 IP",
  },
  {
    id: "sanrio-pochacco",
    groupName: "산리오 / 포차코",
    keywords: ["산리오", "포차코", "산리오 팝업", "포차코 굿즈"],
    actionCopy: "크리에이터 애정 표현과 팬 선물 문화로 확산되는 IP",
  },
  {
    id: "rilakkuma",
    groupName: "리락쿠마",
    keywords: ["리락쿠마", "코리락쿠마", "리락쿠마 팝업", "리락쿠마 굿즈"],
    actionCopy: "코어 팬덤의 소장 욕구와 힐링 무드가 강한 IP",
  },
];

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
};

const sendJson = (response, statusCode, payload) => {
  response.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  });
  response.end(JSON.stringify(payload));
};

const toDateString = (date) => date.toISOString().slice(0, 10);

const getDateRange = () => {
  const end = new Date();
  end.setDate(end.getDate() - 1);

  const start = new Date(end);
  start.setDate(start.getDate() - 29);

  return {
    startDate: toDateString(start),
    endDate: toDateString(end),
  };
};

const requestNaverDatalab = (body) => new Promise((resolve, reject) => {
  const clientId = process.env.NAVER_CLIENT_ID;
  const clientSecret = process.env.NAVER_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    reject(new Error("NAVER_CLIENT_ID and NAVER_CLIENT_SECRET are required."));
    return;
  }

  const requestBody = JSON.stringify(body);
  const request = https.request(
    NAVER_ENDPOINT,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Content-Length": Buffer.byteLength(requestBody),
        "X-Naver-Client-Id": clientId,
        "X-Naver-Client-Secret": clientSecret,
      },
    },
    (naverResponse) => {
      let data = "";

      naverResponse.on("data", (chunk) => {
        data += chunk;
      });

      naverResponse.on("end", () => {
        if (naverResponse.statusCode < 200 || naverResponse.statusCode >= 300) {
          reject(new Error(`Naver API error ${naverResponse.statusCode}: ${data}`));
          return;
        }

        try {
          resolve(JSON.parse(data));
        } catch (error) {
          reject(error);
        }
      });
    }
  );

  request.on("error", reject);
  request.write(requestBody);
  request.end();
});

const summarizeTrend = (group, result) => {
  const data = result.data || [];
  const latest = data[data.length - 1]?.ratio || 0;
  const previous = data.slice(-8, -1);
  const previousAverage = previous.length
    ? previous.reduce((sum, item) => sum + (item.ratio || 0), 0) / previous.length
    : latest;
  const change = latest - previousAverage;
  const score = Math.max(0, Math.min(100, Math.round(latest + Math.max(change, 0) * 0.35)));
  const direction = change >= 0 ? "+" : "";

  return {
    id: group.id,
    title: group.groupName,
    score,
    ratio: Number(latest.toFixed(2)),
    change: Number(change.toFixed(2)),
    copy: `최근 검색 관심도 ${latest.toFixed(1)} · 7일 평균 대비 ${direction}${change.toFixed(1)}p`,
    actionCopy: group.actionCopy,
  };
};

const handleDatalab = async (response) => {
  const { startDate, endDate } = getDateRange();
  const payload = {
    startDate,
    endDate,
    timeUnit: "date",
    keywordGroups: IP_GROUPS.map((group) => ({
      groupName: group.groupName,
      keywords: group.keywords,
    })),
  };

  try {
    const naverPayload = await requestNaverDatalab(payload);
    const items = IP_GROUPS.map((group, index) => summarizeTrend(group, naverPayload.results[index] || {}))
      .sort((a, b) => b.score - a.score);

    sendJson(response, 200, {
      source: "naver-datalab-search",
      startDate,
      endDate,
      updatedAt: new Date().toISOString(),
      items,
    });
  } catch (error) {
    sendJson(response, 500, {
      error: "NAVER_DATALAB_PROXY_ERROR",
      message: error.message,
    });
  }
};

const serveStatic = (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host}`);
  const requestedPath = decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname);
  const filePath = path.normalize(path.join(ROOT, requestedPath));

  if (!filePath.startsWith(ROOT)) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }

  fs.readFile(filePath, (error, content) => {
    if (error) {
      response.writeHead(404);
      response.end("Not found");
      return;
    }

    response.writeHead(200, {
      "Content-Type": MIME_TYPES[path.extname(filePath).toLowerCase()] || "application/octet-stream",
    });
    response.end(content);
  });
};

const server = http.createServer((request, response) => {
  if (request.method === "OPTIONS") {
    sendJson(response, 200, {});
    return;
  }

  if (request.url.startsWith("/api/datalab")) {
    handleDatalab(response);
    return;
  }

  serveStatic(request, response);
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`I-Parkmall portfolio server: http://127.0.0.1:${PORT}`);
  console.log("Set NAVER_CLIENT_ID and NAVER_CLIENT_SECRET before running for live DataLab data.");
});
