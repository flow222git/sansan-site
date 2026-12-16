/** 外部地圖連結（OpenStreetMap）。只在使用者點擊時才會連出去，頁面本身不載入任何外部資源。 */
export const externalMapUrl = ({ lat, lng }) =>
  `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`;
