# 蘭陽線：宜蘭 3D 觀光導覽

沿著海岸鐵路認識宜蘭。先看火車過海，再選一站下車、走近看景點、排出一到三天的行程，最後做成一張可以存成圖片的旅票。

![首頁](assets/fallback.jpg)

## 打開網站

純靜態網站，不用安裝、不用建置。但模組要透過網址載入，直接點兩下 `index.html` 會沒有 3D：

```sh
python3 -m http.server 8000
# 打開 http://localhost:8000
```

也可以直接放上 GitHub Pages。

## 內容在哪裡改

| 檔案 | 內容 |
|---|---|
| `js/data.js` | 六個車站、25 個景點、美食、交通和季節資訊。改文字只動這裡 |
| `js/plan.js` | 分天、排時間、休館和封島提醒 |
| `js/app.js` | 畫面切換與互動 |
| `js/ticket.js` | 旅票圖片 |
| `js/world.js` | 3D 場景、鏡頭、列車行駛 |
| `js/terrain.js` `js/sky.js` | 地形與鐵路、天空與海 |
| `js/landmarks.js` `js/train.js` `js/build.js` | 景點模型、列車、積木工具 |

地圖依真實經緯度簡化，3D 模型由程式產生。實景照片放在 `assets/photos/`，加照片的方法寫在 `js/data.js`。裝置不支援 WebGL 時改用靜態圖片，選景點和排行程照常可用。

## 請留意

- 行程時間是估計值，沒有連接台鐵時刻表。
- 開放時間、休館日和路況會變動，網站只放原則性提醒，出發前以官方公告為準。
- 旅票是紀念品，不能搭車。

## 來源

體驗架構參考 [Tideline](https://github.com/alagappan567/tideline-train-booking-3d-website-showcase) 公開的說明與提示詞；程式、模型與文字為重新製作。使用 [three.js](https://threejs.org)（MIT，見 `vendor/three/LICENSE`）與 Google Fonts 的 Chiron GoRound TC、Barlow Semi Condensed。
