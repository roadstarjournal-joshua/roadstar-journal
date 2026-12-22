/*! RoadStar Journal: Automotive Safe Pricing Tool, v1.0 (30 Nov 2026)
 * Self-contained car affordability calculator. No server calls, no libraries.
 * Use: include safe-pricing.css and this file, then add <div data-rs-safe-pricing></div>
 * where the tool should appear, or call RSSafePricing.mount(element) when the page is shown.
 * Every element ID starts with "stb-" and every class with "stb-"/"rp-", so it won't clash with site code.
 */
(function () {
  "use strict";
  var MARKUP = "<div class=\"stb\" id=\"stb\" data-mode=\"earn\">\n\n  <header class=\"stb-top\">\n    <div class=\"stb-wrap\">\n      <a class=\"stb-logo-link\" href=\"https://roadstarjournal.com\" aria-label=\"RoadStar Journal home\">\n        <svg class=\"stb-logo\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 1804 322\" role=\"img\" aria-label=\"RoadStar\"><title>RoadStar<\/title><path fill=\"currentColor\" fill-rule=\"evenodd\" d=\"M1604.75 102.92 L1597.50 97.75 L1589.25 93.67 L1579.75 90.19 L1571.25 88.11 L1560.75 86.39 L1545.75 85.25 L1534.00 85.25 L1522.00 86.00 L1505.75 88.14 L1493.25 91.22 L1484.00 94.36 L1475.00 98.56 L1469.50 101.72 L1462.25 106.89 L1456.00 112.50 L1448.75 121.00 L1444.72 127.00 L1441.61 132.50 L1438.08 140.00 L1435.44 147.00 L1433.33 154.25 L1433.83 155.33 L1473.00 156.75 L1486.97 156.89 L1488.06 155.97 L1492.44 146.50 L1496.64 140.75 L1499.75 137.64 L1506.00 133.25 L1512.00 130.78 L1519.75 128.89 L1528.00 128.00 L1540.00 128.25 L1548.50 129.81 L1554.50 132.25 L1558.50 135.00 L1561.19 138.00 L1562.39 140.00 L1563.89 144.00 L1564.75 150.75 L1563.81 158.25 L1561.94 168.50 L1560.97 170.03 L1558.50 170.83 L1481.00 184.14 L1463.25 188.22 L1451.50 192.08 L1439.25 197.64 L1435.50 199.64 L1428.75 204.03 L1422.75 208.67 L1414.89 216.50 L1409.67 223.75 L1406.64 229.25 L1404.17 235.00 L1402.22 241.00 L1401.11 246.00 L1400.00 254.75 L1400.00 263.00 L1400.39 267.25 L1401.28 272.75 L1403.36 280.00 L1405.61 285.25 L1408.64 290.50 L1412.14 295.25 L1414.89 298.25 L1421.00 303.67 L1427.25 307.83 L1434.75 311.42 L1443.50 314.56 L1453.00 316.58 L1463.00 317.75 L1477.25 317.50 L1485.50 316.58 L1495.75 314.53 L1505.00 311.61 L1511.50 308.89 L1519.25 304.83 L1526.75 300.03 L1534.50 293.75 L1540.50 287.78 L1541.42 287.44 L1542.00 288.50 L1542.00 310.00 L1542.19 310.92 L1542.81 311.42 L1596.25 311.50 L1597.22 311.08 L1597.33 310.25 L1595.89 304.00 L1595.25 295.50 L1595.75 284.75 L1596.89 276.25 L1620.61 165.25 L1622.36 155.00 L1623.00 147.75 L1622.75 138.25 L1622.36 135.25 L1620.53 126.75 L1618.64 121.50 L1616.08 116.25 L1612.94 111.50 L1608.19 106.00 Z M1553.44 208.36 L1552.86 213.00 L1548.86 232.25 L1544.50 242.25 L1539.92 249.50 L1534.00 256.50 L1527.50 262.11 L1522.75 265.36 L1513.75 269.67 L1507.00 271.78 L1500.50 273.00 L1489.50 273.50 L1482.50 272.83 L1474.75 270.69 L1469.50 267.97 L1466.42 265.25 L1464.33 262.75 L1461.94 257.50 L1461.22 253.00 L1461.00 249.25 L1462.00 242.75 L1464.25 237.25 L1466.64 233.50 L1471.50 228.64 L1476.25 225.39 L1480.25 223.31 L1484.00 221.86 L1494.50 218.89 L1552.00 207.97 Z M720.00 103.89 L714.50 99.61 L707.50 95.61 L697.50 91.36 L690.50 89.25 L680.25 87.14 L671.50 86.00 L660.00 85.25 L648.25 85.25 L636.25 86.00 L619.75 88.14 L610.75 90.28 L600.75 93.33 L591.00 97.61 L582.50 102.42 L576.00 107.19 L569.67 113.00 L562.81 121.00 L558.64 127.25 L554.81 134.25 L551.33 142.00 L548.19 151.00 L547.36 154.47 L547.83 155.31 L553.50 155.75 L563.75 155.75 L587.25 156.75 L601.00 156.89 L602.28 155.75 L605.56 148.25 L609.86 141.75 L613.75 137.67 L619.75 133.44 L626.00 130.81 L633.75 128.89 L642.25 128.00 L651.75 128.00 L658.75 128.86 L666.25 131.11 L671.75 134.25 L675.28 138.00 L676.50 140.00 L677.78 143.25 L678.75 149.25 L678.61 153.00 L676.86 164.25 L675.81 169.22 L675.19 170.00 L674.00 170.53 L595.00 184.17 L585.00 186.28 L574.75 188.97 L562.50 193.33 L551.00 198.86 L540.75 205.53 L534.25 211.00 L531.00 214.25 L526.86 219.25 L523.58 224.00 L520.25 230.25 L518.14 235.25 L516.22 241.25 L515.14 246.25 L514.00 255.50 L514.00 262.25 L515.31 272.50 L517.36 279.75 L520.50 286.75 L523.72 292.00 L526.58 295.75 L531.50 300.75 L538.00 305.75 L543.75 309.14 L552.00 312.67 L557.50 314.50 L567.00 316.58 L577.00 317.75 L591.50 317.50 L605.75 315.53 L613.25 313.56 L619.75 311.36 L625.00 309.14 L633.00 305.03 L640.75 300.03 L645.00 296.86 L654.58 287.78 L655.42 287.44 L656.00 288.50 L656.00 310.00 L656.19 310.92 L656.81 311.42 L710.25 311.50 L711.22 311.08 L711.39 310.25 L709.89 303.75 L709.50 299.00 L709.50 289.25 L710.89 276.75 L734.61 165.50 L736.56 154.25 L737.00 149.25 L737.00 141.75 L736.56 135.75 L735.47 130.00 L733.39 123.25 L731.22 118.25 L727.72 112.50 L723.50 107.25 Z M667.47 208.33 L667.67 209.25 L662.83 232.50 L658.42 242.50 L653.47 250.25 L649.00 255.50 L643.50 260.64 L636.75 265.36 L629.75 268.89 L621.25 271.72 L614.50 273.00 L603.50 273.50 L596.50 272.83 L592.00 271.75 L587.25 270.00 L582.50 267.17 L579.56 264.25 L577.83 261.75 L575.94 257.25 L575.25 252.25 L575.42 246.50 L576.92 240.25 L579.47 235.25 L582.00 232.00 L585.50 228.64 L590.25 225.44 L594.25 223.36 L598.00 221.89 L608.50 218.89 L666.25 207.92 Z M467.00 95.81 L457.00 91.39 L446.75 88.22 L436.50 86.14 L425.00 85.00 L410.50 85.00 L398.25 86.17 L387.50 88.11 L379.25 90.25 L370.00 93.36 L358.00 98.61 L349.00 103.61 L340.00 109.72 L332.25 115.89 L324.00 123.75 L316.64 132.25 L311.75 138.75 L306.92 146.00 L300.00 158.75 L295.33 169.25 L291.19 181.25 L288.14 193.00 L286.17 204.25 L285.00 215.25 L285.00 231.50 L286.17 241.25 L288.28 251.25 L291.36 261.00 L295.56 270.50 L300.69 279.25 L305.89 286.25 L313.25 294.00 L321.75 300.97 L332.00 307.25 L339.25 310.67 L351.00 314.69 L364.75 317.58 L376.75 318.75 L386.00 318.75 L401.75 317.58 L413.00 315.64 L424.00 312.72 L435.25 308.64 L445.25 303.92 L453.50 299.06 L462.50 292.61 L471.50 284.75 L477.83 278.00 L485.03 269.00 L492.00 258.25 L497.97 247.00 L502.61 236.25 L507.50 221.75 L510.61 209.25 L512.58 198.25 L513.75 186.50 L513.50 170.00 L511.61 156.25 L508.75 145.50 L507.42 141.50 L503.75 133.00 L499.11 124.75 L492.86 116.25 L485.75 108.75 L477.00 101.75 Z M430.00 135.08 L434.50 137.39 L439.25 140.67 L443.11 144.42 L446.31 148.50 L449.22 153.50 L451.61 159.25 L453.69 166.75 L454.61 172.25 L455.25 181.25 L455.00 194.75 L453.86 204.00 L452.72 209.75 L450.00 219.50 L447.67 226.00 L444.39 233.25 L442.31 237.25 L437.28 245.00 L429.33 254.11 L422.00 260.25 L416.25 263.92 L410.25 266.89 L402.00 269.78 L397.25 270.86 L390.25 271.75 L382.25 271.75 L375.25 270.89 L370.50 269.58 L365.25 267.44 L359.75 264.19 L356.00 261.00 L350.69 254.50 L348.36 250.50 L345.89 244.75 L344.03 238.25 L343.08 233.00 L342.50 224.75 L342.75 214.50 L344.92 199.00 L346.97 190.50 L349.19 183.50 L354.36 171.25 L360.78 160.50 L368.25 151.25 L374.75 145.33 L380.00 141.47 L388.25 137.00 L396.75 133.92 L401.00 132.89 L407.75 132.00 L413.00 131.75 L422.75 132.89 Z M1803.17 87.31 L1799.75 86.19 L1794.75 85.17 L1787.25 84.50 L1783.00 84.50 L1775.25 85.14 L1770.00 86.28 L1763.50 88.31 L1754.00 92.92 L1746.00 98.58 L1738.00 106.25 L1728.53 118.06 L1728.08 117.72 L1732.64 91.75 L1732.47 90.83 L1731.97 90.42 L1677.25 90.25 L1675.69 91.03 L1675.08 92.50 L1629.25 310.25 L1629.64 311.22 L1630.50 311.50 L1687.50 311.50 L1689.06 310.72 L1689.64 309.25 L1712.97 198.25 L1716.11 188.25 L1721.61 176.00 L1726.56 168.00 L1729.33 164.25 L1733.50 159.53 L1740.75 153.28 L1745.00 150.44 L1749.75 147.97 L1757.50 144.94 L1765.75 142.89 L1776.25 141.75 L1783.00 141.75 L1791.25 142.75 L1792.31 142.33 L1793.64 137.25 L1803.72 88.25 Z M1337.25 22.31 L1336.08 23.28 L1321.67 90.75 L1320.97 91.47 L1320.00 91.75 L1293.50 90.42 L1291.86 90.86 L1291.11 92.50 L1282.53 133.75 L1282.72 134.33 L1283.50 134.72 L1303.75 133.75 L1310.75 133.72 L1311.83 134.14 L1312.14 135.00 L1287.14 252.25 L1286.00 259.50 L1285.56 267.00 L1286.17 276.00 L1287.22 280.75 L1288.94 285.75 L1290.92 289.75 L1293.56 293.75 L1297.00 297.75 L1302.25 302.00 L1306.00 304.25 L1310.75 306.42 L1320.75 309.50 L1328.00 310.75 L1339.00 311.50 L1374.75 311.47 L1375.86 310.72 L1376.42 309.00 L1385.61 265.50 L1385.58 263.64 L1384.75 263.19 L1364.25 263.25 L1359.75 262.86 L1356.00 261.86 L1353.25 260.31 L1351.00 258.00 L1349.56 255.00 L1348.75 251.00 L1348.94 246.75 L1349.89 241.00 L1371.86 138.00 L1372.81 134.50 L1373.31 133.92 L1374.25 133.64 L1385.00 133.75 L1412.25 134.75 L1413.33 134.33 L1414.64 129.75 L1422.64 91.25 L1422.33 90.67 L1421.50 90.39 L1409.00 91.00 L1392.75 91.25 L1385.50 91.75 L1383.00 91.67 L1382.17 90.97 L1384.86 76.50 L1395.64 26.00 L1395.94 23.28 L1395.58 22.56 L1394.50 22.25 Z M1009.39 6.81 L1008.25 6.50 L951.50 6.50 L950.19 7.08 L949.25 9.75 L926.89 115.00 L926.42 116.75 L925.86 117.47 L924.72 117.00 L918.86 109.00 L913.25 103.00 L905.25 96.72 L897.25 92.00 L887.00 88.03 L879.50 86.11 L870.25 85.00 L859.50 85.00 L849.00 86.14 L839.75 88.19 L827.75 92.33 L817.00 97.69 L808.00 103.53 L798.75 111.00 L792.00 117.75 L782.72 129.00 L775.92 139.25 L769.61 151.00 L764.11 163.75 L759.22 178.50 L756.14 191.25 L753.22 209.00 L752.00 223.00 L752.00 235.00 L753.19 248.00 L755.25 258.75 L758.44 269.50 L762.25 278.50 L767.47 287.50 L772.92 294.75 L778.75 300.75 L784.25 305.25 L792.00 310.19 L799.50 313.64 L805.00 315.56 L813.50 317.58 L825.50 318.75 L834.25 318.50 L842.00 317.58 L851.50 315.56 L855.25 314.31 L865.25 310.14 L870.75 307.11 L876.00 303.69 L881.00 299.86 L885.75 295.75 L893.64 287.31 L894.44 286.97 L894.92 288.00 L892.00 309.25 L892.08 310.72 L892.58 311.33 L943.50 311.50 L945.06 310.72 L945.64 309.25 L1009.83 7.75 Z M889.00 138.81 L894.00 141.39 L897.25 143.64 L901.00 147.00 L904.28 151.00 L908.64 159.00 L910.75 165.50 L911.83 170.50 L912.75 179.25 L912.75 186.50 L911.83 195.75 L910.69 202.25 L907.81 213.50 L902.39 227.50 L899.11 233.75 L895.25 240.00 L891.11 245.50 L888.00 249.00 L879.75 256.50 L871.75 261.50 L866.50 263.86 L860.75 265.72 L853.00 267.00 L843.50 266.83 L838.00 265.72 L831.75 263.36 L828.00 261.25 L824.00 258.00 L820.64 254.50 L817.69 250.25 L814.42 243.75 L812.94 239.50 L810.97 229.75 L810.50 222.50 L810.75 210.50 L812.86 196.00 L814.97 187.75 L817.11 181.25 L821.00 172.00 L824.67 165.25 L827.78 160.50 L834.44 152.39 L841.00 146.47 L849.25 141.31 L857.50 137.94 L861.75 136.86 L870.00 135.75 L878.00 135.92 L883.75 137.03 Z M65.03 6.81 L64.14 8.00 L0.11 307.50 L-0.39 310.25 L-0.22 311.06 L1.00 311.50 L61.25 311.50 L62.17 311.22 L62.75 310.50 L85.89 202.00 L87.97 193.81 L89.25 193.19 L145.25 193.25 L154.75 193.94 L160.25 194.97 L165.25 196.69 L169.25 198.67 L172.89 201.47 L175.53 204.50 L177.44 207.75 L179.72 213.75 L181.00 222.00 L181.00 231.50 L179.75 247.75 L174.00 308.25 L174.28 311.08 L175.25 311.50 L235.14 311.33 L235.69 310.50 L242.50 223.75 L242.50 213.75 L241.58 204.75 L240.53 199.50 L238.08 192.00 L234.83 185.50 L231.89 181.25 L227.86 176.72 L223.00 172.78 L217.50 169.50 L211.75 167.06 L211.08 166.31 L212.00 165.56 L223.00 162.69 L232.25 159.42 L243.00 154.25 L250.00 149.94 L256.75 144.86 L263.75 138.25 L269.97 130.50 L275.25 121.75 L278.44 114.75 L281.50 105.75 L283.61 96.25 L284.75 86.50 L284.75 72.75 L283.61 63.50 L282.53 58.50 L280.64 52.25 L276.83 43.75 L272.00 36.00 L268.00 31.25 L262.50 25.89 L255.75 20.94 L249.00 17.00 L239.75 13.14 L230.25 10.22 L220.00 8.14 L210.00 7.00 L197.25 6.50 L66.25 6.50 Z M99.39 141.00 L99.86 137.50 L116.42 60.75 L117.28 59.78 L118.25 59.50 L184.25 59.50 L191.50 60.11 L199.25 61.75 L204.00 63.44 L208.00 65.39 L211.00 67.50 L213.44 69.75 L217.17 74.75 L218.64 78.00 L219.75 81.75 L220.50 88.25 L219.86 98.25 L217.64 107.00 L214.22 114.50 L209.86 121.00 L206.33 124.89 L202.75 128.06 L195.75 132.89 L188.00 136.67 L181.75 138.81 L174.00 140.64 L165.00 141.75 L160.75 142.00 L100.75 142.00 L99.83 141.72 Z M1227.75 15.53 L1217.25 10.33 L1208.50 7.06 L1194.50 3.28 L1183.00 1.19 L1171.50 0.00 L1148.25 -0.25 L1138.75 0.25 L1123.00 2.14 L1108.50 5.25 L1098.00 8.42 L1086.50 13.00 L1077.50 17.72 L1069.50 22.72 L1060.50 30.00 L1053.89 36.75 L1047.72 44.75 L1042.00 54.50 L1037.03 66.50 L1034.11 77.25 L1033.17 82.25 L1032.00 92.00 L1032.00 108.00 L1033.14 116.75 L1034.22 121.75 L1036.36 128.75 L1038.61 134.25 L1041.67 140.25 L1044.72 145.00 L1051.75 153.75 L1060.25 161.61 L1068.25 167.33 L1078.25 172.97 L1086.75 176.67 L1094.50 179.56 L1145.00 194.94 L1154.50 198.17 L1162.00 201.31 L1168.25 204.67 L1171.75 207.19 L1175.00 210.25 L1178.44 215.25 L1179.83 218.75 L1180.83 223.25 L1181.00 230.75 L1179.89 237.25 L1177.39 244.25 L1175.39 247.75 L1170.25 254.00 L1166.00 257.50 L1162.00 260.08 L1157.50 262.44 L1151.75 264.64 L1139.50 267.89 L1124.50 269.50 L1112.75 269.75 L1103.25 268.94 L1097.75 268.08 L1088.50 265.56 L1082.50 263.00 L1079.00 261.11 L1072.25 256.00 L1068.64 252.25 L1065.47 247.75 L1063.08 243.00 L1060.86 235.75 L1059.75 227.50 L1059.75 221.75 L1060.14 218.00 L1059.67 217.17 L999.81 217.17 L999.06 218.25 L998.00 229.75 L998.25 240.75 L999.17 248.75 L1000.25 254.25 L1004.08 266.25 L1006.53 271.75 L1011.81 280.50 L1016.53 286.61 L1020.44 290.86 L1025.25 295.22 L1034.00 301.72 L1045.75 308.14 L1055.75 312.39 L1065.75 315.56 L1079.25 318.58 L1097.00 320.75 L1109.25 321.25 L1131.00 320.75 L1143.50 319.56 L1156.00 317.61 L1169.50 314.50 L1184.25 309.61 L1196.75 303.92 L1206.75 297.97 L1215.50 291.39 L1224.28 282.75 L1231.00 274.00 L1234.83 267.75 L1237.94 261.75 L1240.36 256.00 L1242.56 249.50 L1245.61 236.50 L1246.75 227.75 L1247.00 222.75 L1246.75 207.25 L1245.64 199.25 L1244.53 194.25 L1242.42 187.50 L1240.14 182.00 L1237.08 176.25 L1233.22 170.50 L1227.00 163.25 L1220.50 157.53 L1212.50 151.92 L1206.50 148.50 L1199.25 144.94 L1190.50 141.36 L1180.75 138.19 L1125.75 122.81 L1116.25 119.31 L1112.00 117.08 L1106.19 112.92 L1103.39 110.00 L1101.36 107.25 L1099.08 102.75 L1098.22 100.00 L1097.25 93.50 L1097.25 88.50 L1097.86 83.75 L1099.17 79.25 L1100.61 75.75 L1102.42 72.50 L1105.39 68.50 L1108.75 65.00 L1113.00 61.56 L1121.75 56.83 L1127.25 54.81 L1134.00 53.03 L1141.00 51.94 L1148.75 51.25 L1158.25 51.25 L1166.50 51.94 L1176.50 53.97 L1181.75 55.69 L1186.25 57.61 L1192.75 61.47 L1198.00 65.75 L1203.28 72.50 L1205.44 76.50 L1207.78 83.50 L1208.58 88.50 L1209.00 93.25 L1208.75 98.50 L1209.33 99.56 L1267.50 99.75 L1268.42 99.47 L1269.08 98.50 L1269.50 95.00 L1269.50 88.00 L1268.36 75.00 L1267.58 70.25 L1265.56 62.00 L1263.36 55.75 L1261.17 50.75 L1258.61 45.75 L1255.00 40.00 L1247.75 31.00 L1241.25 24.89 L1237.00 21.53 Z\"/><path fill=\"currentColor\" fill-rule=\"evenodd\" d=\"M1768.36 256.11 L1761.89 275.75 L1761.36 276.56 L1760.00 277.00 L1740.00 277.00 L1739.19 277.42 L1740.50 278.89 L1755.50 289.86 L1756.56 291.25 L1756.00 294.00 L1750.22 312.08 L1750.78 312.22 L1767.25 300.25 L1768.75 299.72 L1770.25 300.47 L1786.58 312.17 L1786.89 311.72 L1780.78 292.75 L1780.69 291.25 L1781.75 289.86 L1797.00 278.69 L1798.06 277.42 L1797.25 277.00 L1777.00 277.00 L1775.92 276.58 L1775.14 275.25 L1768.89 256.33 Z M1768.17 273.25 L1768.86 273.36 L1769.33 274.00 L1771.64 280.75 L1772.56 281.97 L1773.50 282.25 L1780.75 282.25 L1781.67 282.67 L1781.19 283.83 L1775.75 287.81 L1774.69 289.03 L1774.83 290.75 L1776.97 297.25 L1776.64 298.39 L1775.75 298.22 L1770.00 294.00 L1768.75 293.42 L1767.50 293.78 L1761.25 298.31 L1760.56 298.44 L1760.19 298.17 L1762.56 290.25 L1762.56 289.03 L1761.50 287.83 L1756.06 283.83 L1755.53 282.83 L1756.50 282.25 L1763.50 282.25 L1764.92 281.81 L1765.64 280.75 Z\"/><\/svg>\n      <\/a>\n      <a class=\"stb-back\" href=\"https://roadstarjournal.com\">Back to RoadStar Journal<\/a>\n    <\/div>\n  <\/header>\n\n  <main class=\"stb-wrap\">\n    <section class=\"stb-hero\">\n      <h1 class=\"stb-h1\"><span data-show=\"earn\">Automotive Safe Pricing Tool<\/span><span data-show=\"afford\">How much car can you afford on your pay?<\/span><\/h1>\n      <p class=\"stb-lede\"><span data-show=\"earn\">Name the price and your real costs. We'll work out the monthly payment, the interest, the full cost of owning it, and the income it takes to keep that cost at 10% of what you make.<\/span><span data-show=\"afford\">Enter what you make. We'll take 10% of it, subtract gas, insurance and upkeep, and show the most you should pay each month and the most car that buys, so you walk into the dealer knowing your numbers.<\/span><\/p>\n\n      <!-- \"What can I afford?\" is switched off for now: remove hidden here and set AFFORD_ON = true in app.js to bring it back -->\n      <div class=\"stb-tabs\" role=\"tablist\" aria-label=\"Choose a calculator\" hidden>\n        <button type=\"button\" role=\"tab\" id=\"stb-tab-earn\" data-mode=\"earn\" aria-selected=\"true\"><b>What should I earn?<\/b><small>Start with a car's price<\/small><\/button>\n        <button type=\"button\" role=\"tab\" id=\"stb-tab-afford\" data-mode=\"afford\" aria-selected=\"false\" tabindex=\"-1\"><b>What can I afford?<\/b><small>Start with your pay<\/small><\/button>\n      <\/div>\n    <\/section>\n\n    <div class=\"stb-toolbar\">\n      <label class=\"stb-toggle\">\n        <input type=\"checkbox\" id=\"stb-showMath\">\n        <span class=\"stb-switch\" aria-hidden=\"true\"><\/span>\n        <span class=\"stb-toggle-text\">Show the math<small>Open every calculation at once, or tap any <span class=\"stb-info stb-info--static\" aria-hidden=\"true\">i<\/span> for one at a time.<\/small><\/span>\n      <\/label>\n      <button type=\"button\" class=\"stb-link stb-reset-top\" id=\"stb-reset2\">Reset<\/button>\n      <div class=\"stb-toolbar-actions\">\n        <button type=\"button\" class=\"stb-btn stb-btn--ghost\" id=\"stb-copy\">Copy link<\/button>\n        <button type=\"button\" class=\"stb-btn\" id=\"stb-print\" title=\"Opens your print window. Choose Save as PDF to keep a copy.\"><span data-show=\"earn\">Download report<\/span><span data-show=\"afford\">Download dealer report<\/span><\/button>\n        <button type=\"button\" class=\"stb-link\" id=\"stb-reset\">Reset<\/button>\n      <\/div>\n    <\/div>\n\n    <div class=\"stb-grid\">\n      <form class=\"stb-inputs\" id=\"stb-form\" autocomplete=\"off\" novalidate onsubmit=\"return false\">\n\n        <section class=\"stb-group\" data-show=\"afford\" aria-labelledby=\"stb-g0\">\n          <h2 class=\"stb-h2 num\" id=\"stb-g0\"><span><\/span>Your Pay<\/h2>\n          <div class=\"stb-fields\">\n            <div class=\"stb-field stb-field--full\">\n              <div class=\"stb-label-row\">\n                <span class=\"stb-label-l\"><label class=\"stb-label\" for=\"stb-rinc\">What you make, before taxes<\/label><button type=\"button\" class=\"stb-info\" data-math aria-controls=\"stb-m-income\" aria-expanded=\"false\" aria-label=\"Show the math for your pay\">i<\/button><\/span>\n                <div class=\"stb-seg stb-seg--mini\" id=\"stb-incUnit\" role=\"group\" aria-label=\"Pay is per\">\n                  <button type=\"button\" data-v=\"year\" aria-pressed=\"true\">Year<\/button>\n                  <button type=\"button\" data-v=\"month\" aria-pressed=\"false\">Month<\/button>\n                  <button type=\"button\" data-v=\"hour\" aria-pressed=\"false\">Hour<\/button>\n                <\/div>\n              <\/div>\n              <div class=\"stb-box stb-box--big\"><span class=\"stb-pre\">$<\/span><input id=\"stb-rinc\" data-fmt=\"money\" inputmode=\"decimal\" placeholder=\"75,000\"><span class=\"stb-suf\" id=\"stb-rinc-suf\">a year<\/span><\/div>\n              <p class=\"stb-hint\" id=\"stb-rinc-hint\">Your salary, or your hourly wage<\/p>\n            <\/div>\n            <div class=\"stb-field stb-field--full stb-math\" id=\"stb-m-income\"><\/div>\n          <\/div>\n        <\/section>\n\n        <section class=\"stb-group\" aria-labelledby=\"stb-g1\">\n          <h2 class=\"stb-h2 num\" id=\"stb-g1\"><span><\/span>The Car<\/h2>\n          <div class=\"stb-fields\">\n            <div class=\"stb-field stb-field--full\">\n              <label class=\"stb-label\" for=\"stb-price\"><span data-show=\"earn\">Price of the car<\/span><span data-show=\"afford\">Car you have in mind (optional)<\/span><\/label>\n              <div class=\"stb-box stb-box--big\"><span class=\"stb-pre\">$<\/span><input id=\"stb-price\" data-fmt=\"money\" inputmode=\"decimal\" value=\"35,000\" placeholder=\"Optional\"><\/div>\n              <p class=\"stb-hint\" data-show=\"afford\">Add a price to see what that car would cost you each month.<\/p>\n            <\/div>\n            <div class=\"stb-field\">\n              <div class=\"stb-label-row\">\n                <span class=\"stb-label-l\"><label class=\"stb-label\" for=\"stb-down\">Down payment<\/label><button type=\"button\" class=\"stb-info\" aria-controls=\"stb-down-note\" aria-expanded=\"false\" aria-label=\"About down payments\">i<\/button><\/span>\n                <div class=\"stb-seg stb-seg--mini\" id=\"stb-downMode\" role=\"group\" aria-label=\"Down payment in\">\n                  <button type=\"button\" data-v=\"usd\" aria-pressed=\"true\">$<\/button>\n                  <button type=\"button\" data-v=\"pct\" aria-pressed=\"false\">%<\/button>\n                <\/div>\n              <\/div>\n              <div class=\"stb-box\"><span class=\"stb-pre\" id=\"stb-down-pre\">$<\/span><input id=\"stb-down\" data-fmt=\"money\" inputmode=\"decimal\" value=\"5,000\"><span class=\"stb-suf\" id=\"stb-down-suf\" hidden>% of price<\/span><\/div>\n              <p class=\"stb-hint\" id=\"stb-down-hint\">&nbsp;<\/p>\n            <\/div>\n            <div class=\"stb-field\">\n              <label class=\"stb-label\" for=\"stb-fees\">Fees<\/label>\n              <div class=\"stb-box\"><span class=\"stb-pre\">$<\/span><input id=\"stb-fees\" data-fmt=\"money\" inputmode=\"decimal\" value=\"1,000\"><\/div>\n              <p class=\"stb-hint\">Dealer doc fee, title and registration<\/p>\n            <\/div>\n            <div class=\"stb-field stb-field--full stb-note stb-pop\" id=\"stb-down-note\">\n              <span class=\"stb-note-k\">The down payment rule<\/span>\n              <p>Aim for at least <b>20% down on a new car<\/b> and <b>10% on a used one<\/b>. New cars lose value fastest in the first year, so a bigger down payment keeps you from owing more than the car is worth. It also shrinks the loan, the payment and the interest.<\/p>\n              <p id=\"stb-down-rule\">&nbsp;<\/p>\n              <p id=\"stb-down-per1k\">&nbsp;<\/p>\n            <\/div>\n            <div class=\"stb-field stb-field--full\">\n              <label class=\"stb-label\" for=\"stb-state\">State<\/label>\n              <div class=\"stb-box stb-box--select\"><select id=\"stb-state\"><\/select><\/div>\n            <\/div>\n            <div class=\"stb-field\">\n              <div class=\"stb-label-row\"><span class=\"stb-label-l\"><label class=\"stb-label\" for=\"stb-stateRate\">State tax<\/label><button type=\"button\" class=\"stb-info\" data-math aria-controls=\"stb-m-tax\" aria-expanded=\"false\" aria-label=\"Show the math for sales tax\">i<\/button><\/span><\/div>\n              <div class=\"stb-box\"><input id=\"stb-stateRate\" data-fmt=\"rate\" inputmode=\"decimal\" value=\"6.25\"><span class=\"stb-suf\">%<\/span><\/div>\n              <p class=\"stb-hint\" id=\"stb-state-note\">&nbsp;<\/p>\n            <\/div>\n            <div class=\"stb-field\">\n              <label class=\"stb-label\" for=\"stb-localRate\">Local tax<\/label>\n              <div class=\"stb-box\"><input id=\"stb-localRate\" data-fmt=\"rate\" inputmode=\"decimal\" value=\"0\"><span class=\"stb-suf\">%<\/span><\/div>\n              <p class=\"stb-hint\">City or county rate, if your state adds one<\/p>\n            <\/div>\n            <div class=\"stb-field stb-field--full stb-math\" id=\"stb-m-tax\"><\/div>\n            <div class=\"stb-field stb-field--full stb-toggle-row\">\n              <label class=\"stb-toggle\">\n                <input type=\"checkbox\" id=\"stb-roll\" checked>\n                <span class=\"stb-switch\" aria-hidden=\"true\"><\/span>\n                <span class=\"stb-toggle-text\">Roll taxes and fees into the loan<small>Off means you pay them up front, on top of your down payment.<\/small><\/span>\n              <\/label>\n              <button type=\"button\" class=\"stb-info\" data-math aria-controls=\"stb-m-borrow\" aria-expanded=\"false\" aria-label=\"Show the math for the amount borrowed\">i<\/button>\n            <\/div>\n            <div class=\"stb-field stb-field--full stb-math\" id=\"stb-m-borrow\"><\/div>\n          <\/div>\n        <\/section>\n\n        <section class=\"stb-group\" aria-labelledby=\"stb-g2\">\n          <h2 class=\"stb-h2 num\" id=\"stb-g2\"><span><\/span>The Loan<\/h2>\n          <div class=\"stb-fields\">\n            <div class=\"stb-field\">\n              <div class=\"stb-label-row\"><span class=\"stb-label-l\"><label class=\"stb-label\" for=\"stb-apr\">Interest rate (APR)<\/label><button type=\"button\" class=\"stb-info\" data-math aria-controls=\"stb-m-pay\" aria-expanded=\"false\" aria-label=\"Show the math for the monthly payment\">i<\/button><\/span><\/div>\n              <div class=\"stb-box\"><input id=\"stb-apr\" data-fmt=\"rate\" inputmode=\"decimal\" value=\"6.5\"><span class=\"stb-suf\">%<\/span><\/div>\n              <p class=\"stb-hint\">Use 0 if you're paying cash<\/p>\n            <\/div>\n            <div class=\"stb-field\">\n              <span class=\"stb-label\" id=\"stb-term-label\">Loan length (months)<\/span>\n              <div class=\"stb-seg\" id=\"stb-term\" role=\"group\" aria-labelledby=\"stb-term-label\">\n                <button type=\"button\" data-v=\"36\" aria-pressed=\"false\">36<\/button>\n                <button type=\"button\" data-v=\"48\" aria-pressed=\"false\">48<\/button>\n                <button type=\"button\" data-v=\"60\" aria-pressed=\"true\">60<\/button>\n                <button type=\"button\" data-v=\"72\" aria-pressed=\"false\">72<\/button>\n                <button type=\"button\" data-v=\"84\" aria-pressed=\"false\">84<\/button>\n              <\/div>\n              <div class=\"stb-box stb-own-box\" id=\"stb-termN-box\" hidden><input id=\"stb-termN\" data-fmt=\"int\" inputmode=\"numeric\" value=\"60\" aria-label=\"Your loan length in months\"><span class=\"stb-suf\">months<\/span><\/div>\n              <p class=\"stb-hint\" id=\"stb-term-hint\">5 years<\/p>\n              <label class=\"stb-tick\"><input type=\"checkbox\" id=\"stb-termOwn\"><span class=\"stb-tick-box\" aria-hidden=\"true\"><\/span><span class=\"stb-tick-text\">Oh, you really want to stretch it?<small>Type your own loan length, 6 to 120 months<\/small><\/span><\/label>\n            <\/div>\n            <div class=\"stb-field stb-field--full stb-math\" id=\"stb-m-pay\"><\/div>\n          <\/div>\n        <\/section>\n\n        <section class=\"stb-group\" aria-labelledby=\"stb-g3\">\n          <div class=\"stb-h2-row\"><h2 class=\"stb-h2 num\" id=\"stb-g3\"><span><\/span>Running Costs<\/h2><div class=\"stb-seg stb-seg--mini\" id=\"stb-runUnit\" role=\"group\" aria-label=\"Show running costs\"><button type=\"button\" data-v=\"month\" aria-pressed=\"true\">Monthly<\/button><button type=\"button\" data-v=\"year\" aria-pressed=\"false\">Yearly<\/button><\/div><\/div>\n          <div class=\"stb-fields\">\n            <div class=\"stb-field\">\n              <label class=\"stb-label\" for=\"stb-miles\">Miles you drive<\/label>\n              <div class=\"stb-box\"><input id=\"stb-miles\" data-fmt=\"int\" inputmode=\"numeric\" value=\"1,000\"><span class=\"stb-suf\" id=\"stb-miles-suf\">a month<\/span><\/div>\n              <p class=\"stb-hint\" id=\"stb-miles-hint\">&nbsp;<\/p>\n            <\/div>\n            <div class=\"stb-field\">\n              <label class=\"stb-label\" for=\"stb-mpg\">Fuel economy<\/label>\n              <div class=\"stb-box\"><input id=\"stb-mpg\" data-fmt=\"dec\" inputmode=\"decimal\" value=\"28\"><span class=\"stb-suf\">mpg<\/span><\/div>\n              <p class=\"stb-hint\">Combined rating on the window sticker<\/p>\n            <\/div>\n            <div class=\"stb-field\">\n              <div class=\"stb-label-row\"><span class=\"stb-label-l\"><label class=\"stb-label\" for=\"stb-gas\">Gas price<\/label><button type=\"button\" class=\"stb-info\" data-math aria-controls=\"stb-m-gas\" aria-expanded=\"false\" aria-label=\"Show the math for gas\">i<\/button><\/span><\/div>\n              <div class=\"stb-box\"><span class=\"stb-pre\">$<\/span><input id=\"stb-gas\" data-fmt=\"cents\" inputmode=\"decimal\" value=\"3.75\"><span class=\"stb-suf\">a gallon<\/span><\/div>\n              <p class=\"stb-hint\" id=\"stb-gas-hint\">&nbsp;<\/p>\n            <\/div>\n            <div class=\"stb-field\">\n              <label class=\"stb-label\" for=\"stb-ins\">Insurance<\/label>\n              <div class=\"stb-box\"><span class=\"stb-pre\">$<\/span><input id=\"stb-ins\" data-fmt=\"money\" inputmode=\"decimal\" value=\"180\"><span class=\"stb-suf\" id=\"stb-ins-suf\">a month<\/span><\/div>\n              <p class=\"stb-hint\" id=\"stb-ins-hint\">Get a real quote for this car if you can<\/p>\n            <\/div>\n            <div class=\"stb-field\">\n              <label class=\"stb-label\" for=\"stb-maint\">Maintenance<\/label>\n              <div class=\"stb-box\"><span class=\"stb-pre\">$<\/span><input id=\"stb-maint\" data-fmt=\"money\" inputmode=\"decimal\" value=\"100\"><span class=\"stb-suf\" id=\"stb-maint-suf\">a month<\/span><\/div>\n              <p class=\"stb-hint\" id=\"stb-maint-hint\">Oil, tires, brakes and repairs, averaged<\/p>\n            <\/div>\n            <div class=\"stb-field stb-field--full stb-math\" id=\"stb-m-gas\"><\/div>\n          <\/div>\n        <\/section>\n      <\/form>\n\n      <!-- ===== What should I earn? results ===== -->\n      <aside class=\"stb-results\" id=\"stb-results\" data-show=\"earn\" aria-label=\"Your results\">\n        <div class=\"stb-k-row\"><span class=\"stb-k\">Estimated car payment<\/span><button type=\"button\" class=\"stb-info\" data-math aria-controls=\"stb-m-pay-r\" aria-expanded=\"false\" aria-label=\"Show the math for the car payment\">i<\/button><\/div>\n        <div class=\"stb-pay\" aria-live=\"polite\"><b id=\"stb-r-pay\">$0<\/b><span>/mo<\/span><\/div>\n        <p class=\"stb-sub\" id=\"stb-r-loan\">&nbsp;<\/p>\n        <a class=\"stb-paylink\" id=\"stb-budget\" href=\"#tools-paycheck-planner\">Budget around this car<\/a>\n        <div class=\"stb-math\" id=\"stb-m-pay-r\"><\/div>\n\n        <dl class=\"stb-rows\">\n          <div class=\"stb-row\"><dt>Car payment<\/dt><span class=\"stb-mbar\" aria-hidden=\"true\"><i id=\"stb-b-pay\"><\/i><\/span><dd id=\"stb-r-row-pay\">$0<\/dd><\/div>\n          <div class=\"stb-row\"><dt>Gas<\/dt><span class=\"stb-mbar\" aria-hidden=\"true\"><i id=\"stb-b-gas\"><\/i><\/span><dd id=\"stb-r-row-gas\">$0<\/dd><\/div>\n          <div class=\"stb-row\"><dt>Insurance<\/dt><span class=\"stb-mbar\" aria-hidden=\"true\"><i id=\"stb-b-ins\"><\/i><\/span><dd id=\"stb-r-row-ins\">$0<\/dd><\/div>\n          <div class=\"stb-row\"><dt>Maintenance<\/dt><span class=\"stb-mbar\" aria-hidden=\"true\"><i id=\"stb-b-maint\"><\/i><\/span><dd id=\"stb-r-row-maint\">$0<\/dd><\/div>\n          <div class=\"stb-row stb-row--total\"><dt>Total cost to own<button type=\"button\" class=\"stb-info\" data-math aria-controls=\"stb-m-total\" aria-expanded=\"false\" aria-label=\"Show the math for the total cost to own\">i<\/button><\/dt><dd id=\"stb-r-total\">$0/mo<\/dd><\/div>\n        <\/dl>\n        <div class=\"stb-math\" id=\"stb-m-total\"><\/div>\n\n        <div class=\"stb-share\">\n          <div class=\"stb-share-head\">\n            <label class=\"stb-k\" for=\"stb-pct\">Share of your income<br>for this car<\/label>\n            <div class=\"stb-share-val\"><span class=\"js-pct\">10%<\/span><\/div>\n          <\/div>\n          <input class=\"stb-range js-range\" type=\"range\" id=\"stb-pct\" min=\"5\" max=\"20\" step=\"1\" value=\"10\">\n          <div class=\"stb-ticks\" id=\"stb-pct-ticks\" aria-hidden=\"true\"><span>5%<\/span><span style=\"left:33.333%\">10% safe<\/span><span style=\"left:66.667%\">15% stretch<\/span><span>20%<\/span><\/div>\n          <div class=\"stb-box stb-own-box\" id=\"stb-pctN-box\" hidden><input id=\"stb-pctN\" data-fmt=\"rate\" inputmode=\"decimal\" value=\"10\" aria-label=\"Your share of income for this car\"><span class=\"stb-suf\">% of income<\/span><\/div>\n          <p class=\"stb-hint stb-own-hint\" id=\"stb-pct-hint\" hidden><\/p>\n          <label class=\"stb-tick\"><input type=\"checkbox\" id=\"stb-pctOwn\"><span class=\"stb-tick-box\" aria-hidden=\"true\"><\/span><span class=\"stb-tick-text\">Oh, you really want to stretch it?<small>Type your own share of income, 1% to 100%<\/small><\/span><\/label>\n          <div class=\"stb-status\" id=\"stb-r-status\" hidden><span class=\"stb-pill stb-pill--active js-status-pill\">Safe<\/span><span class=\"js-status-text\"><\/span><\/div>\n          <div class=\"stb-basis\" id=\"stb-r-basis\" hidden>\n            <span class=\"stb-k\">Count against your income<\/span>\n            <div class=\"stb-seg stb-seg--small js-basis\" role=\"group\" aria-label=\"Count against your income\">\n              <button type=\"button\" data-v=\"total\" aria-pressed=\"true\">Total cost to own<\/button>\n              <button type=\"button\" data-v=\"payment\" aria-pressed=\"false\">Payment only<\/button>\n            <\/div>\n          <\/div>\n        <\/div>\n\n        <div class=\"stb-earn\" aria-live=\"polite\">\n          <div class=\"stb-k-row\"><span class=\"stb-k\">You should earn at least<\/span><button type=\"button\" class=\"stb-info\" data-math aria-controls=\"stb-m-earn\" aria-expanded=\"false\" aria-label=\"Show the math for the income needed\">i<\/button><\/div>\n          <p class=\"stb-earn-m\"><span id=\"stb-r-month\">$0<\/span><small>a month<\/small><\/p>\n          <p class=\"stb-earn-y\"><span id=\"stb-r-year\">$0<\/span><small>a year<\/small><\/p>\n          <p class=\"stb-sub\" id=\"stb-r-hourly\">&nbsp;<\/p>\n          <div class=\"stb-math\" id=\"stb-m-earn\"><\/div>\n        <\/div>\n\n        <div class=\"stb-check\" id=\"stb-r-check\" hidden>\n          <label class=\"stb-k\" for=\"stb-income\">Check your own salary (optional)<\/label>\n          <div class=\"stb-box\"><span class=\"stb-pre\">$<\/span><input id=\"stb-income\" data-fmt=\"money\" inputmode=\"decimal\" placeholder=\"Yearly salary, before taxes\"><span class=\"stb-suf\">a year<\/span><\/div>\n          <div class=\"stb-verdict\" id=\"stb-r-verdict\" hidden>\n            <span class=\"stb-pill\" id=\"stb-r-verdict-pill\">Safe to buy<\/span>\n            <div class=\"stb-meter\" id=\"stb-r-meter\" aria-hidden=\"true\"><span class=\"stb-meter-fill\" id=\"stb-r-meter-fill\"><\/span><span class=\"stb-meter-tick\" id=\"stb-r-meter-t10\"><span>10%<\/span><\/span><span class=\"stb-meter-tick\" id=\"stb-r-meter-tl\"><span><\/span><\/span><\/div>\n            <p id=\"stb-r-verdict-text\"><\/p>\n            <p id=\"stb-r-verdict-max\"><\/p>\n          <\/div>\n        <\/div>\n\n        <div class=\"stb-meta\">\n          <div><span class=\"stb-k\">Due at signing<\/span><b id=\"stb-r-upfront\">$0<\/b><\/div>\n          <div><span class=\"stb-k\">Sales tax<\/span><b id=\"stb-r-tax\">$0<\/b><\/div>\n          <div><span class=\"stb-k\">Interest paid<\/span><b id=\"stb-r-interest\">$0<\/b><\/div>\n          <div><span class=\"stb-k\">Car's total cost<\/span><b id=\"stb-r-all\">$0<\/b><\/div>\n        <\/div>\n      <\/aside>\n\n      <!-- ===== What can I afford? results ===== -->\n      <aside class=\"stb-results\" id=\"stb-afford\" data-show=\"afford\" aria-label=\"What you can afford\">\n        <div class=\"stb-empty\" id=\"stb-a-empty\">\n          <span class=\"stb-k\">Your car budget<\/span>\n          <p>Enter what you make to see your monthly car budget, the payment to ask for and the most car it buys.<\/p>\n        <\/div>\n        <div id=\"stb-a-body\">\n          <span class=\"stb-k\">Your car budget<\/span>\n          <div class=\"stb-pay\" aria-live=\"polite\"><b id=\"stb-a-budget\">$0<\/b><span>/mo<\/span><\/div>\n          <p class=\"stb-sub\" id=\"stb-a-budget-sub\">&nbsp;<\/p>\n\n          <div class=\"stb-share stb-share--top\">\n            <div class=\"stb-share-head\">\n              <label class=\"stb-k\" for=\"stb-pct2\">Share of your income<br>for a car<\/label>\n              <div class=\"stb-share-val\"><span class=\"js-pct\">10%<\/span><\/div>\n            <\/div>\n            <input class=\"stb-range js-range\" type=\"range\" id=\"stb-pct2\" min=\"5\" max=\"20\" step=\"1\" value=\"10\">\n            <div class=\"stb-ticks\" aria-hidden=\"true\"><span>5%<\/span><span style=\"left:33.333%\">10% safe<\/span><span style=\"left:66.667%\">15% stretch<\/span><span>20%<\/span><\/div>\n            <div class=\"stb-status\"><span class=\"stb-pill stb-pill--active js-status-pill\">Safe<\/span><span class=\"js-status-text\"><\/span><\/div>\n            <div class=\"stb-basis\">\n              <span class=\"stb-k\">What the budget covers<\/span>\n              <div class=\"stb-seg stb-seg--small js-basis\" role=\"group\" aria-label=\"What the budget covers\">\n                <button type=\"button\" data-v=\"total\" aria-pressed=\"true\">Total cost to own<\/button>\n                <button type=\"button\" data-v=\"payment\" aria-pressed=\"false\">Payment only<\/button>\n              <\/div>\n            <\/div>\n          <\/div>\n\n          <dl class=\"stb-rows\">\n            <div class=\"stb-row\"><dt>Car budget<\/dt><dd id=\"stb-a-row-budget\">$0<\/dd><\/div>\n            <div class=\"stb-row\" data-basis=\"total\"><dt>Gas<\/dt><dd id=\"stb-a-row-gas\">$0<\/dd><\/div>\n            <div class=\"stb-row\" data-basis=\"total\"><dt>Insurance<\/dt><dd id=\"stb-a-row-ins\">$0<\/dd><\/div>\n            <div class=\"stb-row\" data-basis=\"total\"><dt>Maintenance<\/dt><dd id=\"stb-a-row-maint\">$0<\/dd><\/div>\n            <div class=\"stb-row stb-row--total\"><dt>Left for the car payment<button type=\"button\" class=\"stb-info\" data-math aria-controls=\"stb-m-a-pay\" aria-expanded=\"false\" aria-label=\"Show the math for the payment budget\">i<\/button><\/dt><dd id=\"stb-a-row-left\">$0/mo<\/dd><\/div>\n          <\/dl>\n          <div class=\"stb-math\" id=\"stb-m-a-pay\"><\/div>\n\n          <div class=\"stb-earn\" aria-live=\"polite\">\n            <span class=\"stb-k\">At the dealer, ask for<\/span>\n            <p class=\"stb-earn-y\"><span id=\"stb-a-maxpay\">$0<\/span><small>a month or less<\/small><\/p>\n            <p class=\"stb-sub\" id=\"stb-a-maxpay-sub\">&nbsp;<\/p>\n          <\/div>\n\n          <div class=\"stb-afford-price\">\n            <div class=\"stb-k-row\"><span class=\"stb-k\">That buys a car priced up to<\/span><button type=\"button\" class=\"stb-info\" data-math aria-controls=\"stb-m-a-price\" aria-expanded=\"false\" aria-label=\"Show the math for the most car you can afford\">i<\/button><\/div>\n            <p class=\"stb-earn-m\"><span id=\"stb-a-price\">$0<\/span><\/p>\n            <p class=\"stb-sub\" id=\"stb-a-price-sub\">&nbsp;<\/p>\n            <div class=\"stb-math\" id=\"stb-m-a-price\"><\/div>\n          <\/div>\n\n          <div class=\"stb-check\" id=\"stb-a-check\" hidden>\n            <span class=\"stb-k\">The car you have in mind<\/span>\n            <div class=\"stb-verdict\">\n              <span class=\"stb-pill\" id=\"stb-a-check-pill\">Safe to buy<\/span>\n              <p id=\"stb-a-check-text\"><\/p>\n              <p id=\"stb-a-check-gap\"><\/p>\n            <\/div>\n          <\/div>\n\n          <div class=\"stb-meta\">\n            <div><span class=\"stb-k\">Out-the-door up to<\/span><b id=\"stb-a-otd\">$0<\/b><\/div>\n            <div><span class=\"stb-k\">Most you can borrow<\/span><b id=\"stb-a-loan\">$0<\/b><\/div>\n            <div><span class=\"stb-k\">Due at signing<\/span><b id=\"stb-a-upfront\">$0<\/b><\/div>\n            <div><span class=\"stb-k\">Interest on that loan<\/span><b id=\"stb-a-interest\">$0<\/b><\/div>\n          <\/div>\n        <\/div>\n      <\/aside>\n    <\/div>\n  <\/main>\n\n  <section class=\"stb-sec\" id=\"stb-sec-range\" data-show=\"afford\" aria-labelledby=\"stb-g6\">\n    <div class=\"stb-wrap\">\n      <h2 class=\"stb-h2 num\" id=\"stb-g6\"><span><\/span>Your Buying Range<\/h2>\n      <p class=\"stb-sec-intro\">The same paycheck buys a different car depending on how long you finance and how much of your income you're willing to use. Take these numbers with you when you shop.<\/p>\n      <div class=\"stb-int stb-int--even\">\n        <div>\n          <span class=\"stb-k\">By loan length<\/span>\n          <table class=\"stb-table\" id=\"stb-a-terms\" style=\"margin-top:12px\"><\/table>\n          <p class=\"stb-hint\">Longer loans buy more car for the same payment, but you pay more interest. Tap a row to switch.<\/p>\n        <\/div>\n        <div>\n          <span class=\"stb-k\">By share of your income<\/span>\n          <table class=\"stb-table\" id=\"stb-a-shares\" style=\"margin-top:12px\"><\/table>\n          <p class=\"stb-hint\">Tap a row to try that share.<\/p>\n        <\/div>\n      <\/div>\n    <\/div>\n  <\/section>\n\n  <section class=\"stb-sec\" id=\"stb-sec-interest\" aria-labelledby=\"stb-g4\">\n    <div class=\"stb-wrap\">\n      <h2 class=\"stb-h2 num\" id=\"stb-g4\"><span><\/span>Interest Over the Life of the Loan<\/h2>\n      <p class=\"stb-sec-intro\" id=\"stb-i-basis\" data-show=\"afford\">&nbsp;<\/p>\n      <div class=\"stb-int\">\n        <div>\n          <div class=\"stb-k-row\"><span class=\"stb-k\">Total interest you'll pay<\/span><button type=\"button\" class=\"stb-info\" data-math aria-controls=\"stb-m-interest\" aria-expanded=\"false\" aria-label=\"Show the math for the interest\">i<\/button><\/div>\n          <b class=\"stb-int-big\" id=\"stb-i-total\">$0<\/b>\n          <p class=\"stb-sub\" id=\"stb-i-sub\">&nbsp;<\/p>\n          <div class=\"stb-split\" aria-hidden=\"true\"><span class=\"stb-split-p\" id=\"stb-i-bar-p\"><\/span><span class=\"stb-split-i\" id=\"stb-i-bar-i\"><\/span><\/div>\n          <div class=\"stb-split-key\">\n            <span><i style=\"background:#6B6E73\"><\/i>Borrowed<b id=\"stb-i-principal\">$0<\/b><\/span>\n            <span><i style=\"background:#AD0304\"><\/i>Interest<b id=\"stb-i-interest\">$0<\/b><\/span>\n          <\/div>\n          <dl class=\"stb-rows\">\n            <div class=\"stb-row\"><dt>Total of all payments<\/dt><dd id=\"stb-i-paid\">$0<\/dd><\/div>\n            <div class=\"stb-row\"><dt>Paid back for every $1 borrowed<\/dt><dd id=\"stb-i-per\">$0<\/dd><\/div>\n            <div class=\"stb-row\"><dt>Each extra 1% of APR adds<\/dt><dd id=\"stb-i-plus1\">$0<\/dd><\/div>\n            <div class=\"stb-row\"><dt>Each extra $1,000 down saves<\/dt><dd id=\"stb-i-down1k\">$0<\/dd><\/div>\n          <\/dl>\n          <div class=\"stb-math\" id=\"stb-m-interest\"><\/div>\n        <\/div>\n        <div>\n          <span class=\"stb-k\">Compare loan lengths<\/span>\n          <table class=\"stb-table\" id=\"stb-i-compare\" style=\"margin-top:12px\"><\/table>\n          <p class=\"stb-hint\">Longer loans lower the payment but cost more in interest. Tap a row to switch.<\/p>\n        <\/div>\n      <\/div>\n      <details class=\"stb-years\">\n        <summary>See it year by year<\/summary>\n        <table class=\"stb-table\" id=\"stb-i-years\"><\/table>\n      <\/details>\n    <\/div>\n  <\/section>\n\n  <section class=\"stb-end\" id=\"stb-end\" aria-labelledby=\"stb-end-h\">\n    <div class=\"stb-wrap\">\n      <h2 class=\"stb-end-h\" id=\"stb-end-h\">Take these numbers with you<\/h2>\n      <div class=\"stb-end-slot\" id=\"stb-end-slot\"><\/div>\n    <\/div>\n  <\/section>\n\n  <section class=\"stb-how\">\n    <div class=\"stb-wrap\">\n      <h2 class=\"stb-h2\">How We Figure It<\/h2>\n      <div class=\"stb-how-grid\">\n        <div>\n          <span class=\"stb-how-n\">01<\/span>\n          <h3>The Payment<\/h3>\n          <p>Price plus sales tax and fees, minus your down payment, is the amount you borrow. A standard car-loan formula turns that, your rate and the loan length into a monthly payment. Everything you pay above what you borrowed is interest.<\/p>\n        <\/div>\n        <div>\n          <span class=\"stb-how-n\">02<\/span>\n          <h3>The Cost to Own<\/h3>\n          <p>A car costs more than its payment. We add gas (miles \u00f7 mpg \u00d7 gas price), insurance and maintenance to get what the car really takes out of your month.<\/p>\n        <\/div>\n        <div>\n          <span class=\"stb-how-n\">03<\/span>\n          <h3>The Income You Need<\/h3>\n          <p>A common rule of thumb keeps the whole cost of a car at or under 10% of monthly / annual income over the lifetime of the loan, counting income before taxes. We divide your monthly cost by that share to get the income it takes. Slide it to 15% if you're willing to stretch.<\/p>\n        <\/div>\n        <div data-show=\"afford\">\n          <span class=\"stb-how-n\">04<\/span>\n          <h3>Running It Backwards<\/h3>\n          <p>\"What can I afford?\" starts with your pay. 10% of it, minus gas, insurance and maintenance, is the most to spend on the payment. The loan formula turns that payment into the most you can borrow, and then into a price.<\/p>\n        <\/div>\n      <\/div>\n    <\/div>\n  <\/section>\n\n  <footer class=\"stb-foot\">\n    <div class=\"stb-wrap\">\n      <p>Estimates only, not financial advice. Your real rate, taxes and insurance will depend on your credit, your car and where you live.<\/p>\n      <p>State tax rates are each state's base rate on a vehicle purchase (checked November 2026); some states add local taxes or tax cars differently, so check with your DMV. Income figures are before taxes.<\/p>\n    <\/div>\n  <\/footer>\n\n  <button type=\"button\" class=\"stb-bar\" id=\"stb-bar\" aria-label=\"Jump to your results\">\n    <span class=\"stb-bar-item\"><small id=\"stb-bar-k1\">Car payment<\/small><b id=\"stb-bar-v1\">$0/mo<\/b><\/span>\n    <span class=\"stb-bar-item\"><small id=\"stb-bar-k2\">Earn at least<\/small><b id=\"stb-bar-v2\">$0/yr<\/b><\/span>\n    <span class=\"stb-bar-go\">Results \u2193<\/span>\n  <\/button>\n<\/div>\n\n<div class=\"stb stb-report\" id=\"stb-report\" aria-hidden=\"true\"><\/div>\n";
  var instance = null;

  function mount(container, opts) {
    opts = opts || {};
    if (typeof container === "string") container = document.querySelector(container);
    if (!container) return null;
    var existing = document.getElementById("stb");
    if (instance && existing) {
      // Already built: move it into this container instead of making a second copy.
      if (existing.parentNode !== container) container.appendChild(existing);
      return instance;
    }
    var tmp = document.createElement("div");
    tmp.innerHTML = MARKUP;
    var root = tmp.querySelector("#stb"), report = tmp.querySelector("#stb-report");
    if (!opts.standalone) root.classList.add("is-embed");
    container.appendChild(root);
    if (!document.getElementById("stb-report")) document.body.appendChild(report);
    instance = init(root, opts);
    return instance;
  }

  function init(root, opts) {

    /* State vehicle tax rates (state level, before local taxes).
       Sources: Florida DOR TIP 26A01-01 (Feb 2026) and state DMV notices; checked Nov 2026.
       [code, name, rate %, note, special rule] */
    var STATES = [
    ["AL","Alabama",2,"Counties and cities add their own rate."],
    ["AK","Alaska",0,"No state tax. Some cities and boroughs add one."],
    ["AZ","Arizona",5.6,"Cities and counties add their own rate."],
    ["AR","Arkansas",6.5,"Plus local rates. Lower rate on some cheaper used cars."],
    ["CA","California",7.25,"Includes the statewide base. Many areas add more."],
    ["CO","Colorado",2.9,"Cities, counties and districts add their own rate."],
    ["CT","Connecticut",6.35,"7.75% on cars over $50,000.","ct"],
    ["DE","Delaware",5.25,"No sales tax. This is Delaware's document fee."],
    ["DC","District of Columbia",6,"DC's excise tax varies by weight and fuel economy."],
    ["FL","Florida",6,"Counties add a surtax on part of the price."],
    ["GA","Georgia",7,"Title Ad Valorem Tax, charged on the car's value."],
    ["HI","Hawaii",4,"General excise tax. Some counties add a surcharge."],
    ["ID","Idaho",6,""],
    ["IL","Illinois",6.25,"Plus local rates in many areas."],
    ["IN","Indiana",7,""],
    ["IA","Iowa",5,"Iowa's one-time registration fee."],
    ["KS","Kansas",6.5,"Plus local rates."],
    ["KY","Kentucky",6,"Motor vehicle usage tax."],
    ["LA","Louisiana",5,"Parishes add their own rate."],
    ["ME","Maine",5.5,""],
    ["MD","Maryland",6.5,"Excise tax, paid when you title the car."],
    ["MA","Massachusetts",6.25,""],
    ["MI","Michigan",6,""],
    ["MN","Minnesota",6.875,"Motor vehicle sales tax."],
    ["MS","Mississippi",5,"Plus local rates in some areas."],
    ["MO","Missouri",4.225,"Plus local rates."],
    ["MT","Montana",0,"No sales tax."],
    ["NE","Nebraska",5.5,"Plus local rates."],
    ["NV","Nevada",6.85,"Counties add more, up to about 8.4%."],
    ["NH","New Hampshire",0,"No sales tax."],
    ["NJ","New Jersey",6.625,""],
    ["NM","New Mexico",4,"Motor vehicle excise tax."],
    ["NY","New York",4,"Plus your county rate."],
    ["NC","North Carolina",3,"Highway use tax."],
    ["ND","North Dakota",5,"Motor vehicle excise tax."],
    ["OH","Ohio",5.75,"Plus your county rate."],
    ["OK","Oklahoma",4.5,"3.25% excise plus 1.25% sales tax on new cars."],
    ["OR","Oregon",0.5,"No sales tax. 0.5% privilege tax on new cars only."],
    ["PA","Pennsylvania",6,"Allegheny County adds 1%, Philadelphia 2%."],
    ["RI","Rhode Island",7,""],
    ["SC","South Carolina",5,"Capped at $500 in total.","sc"],
    ["SD","South Dakota",4,"Motor vehicle excise tax."],
    ["TN","Tennessee",7,"Plus a local tax on part of the price."],
    ["TX","Texas",6.25,"No local tax on car purchases."],
    ["UT","Utah",4.85,"Plus statewide and local add-ons."],
    ["VT","Vermont",6,"Purchase and use tax."],
    ["VA","Virginia",4.15,"Sales and use tax ($75 minimum)."],
    ["WA","Washington",6.8,"6.5% plus 0.3% on vehicles, plus local rates. Extra tax on cars over $100,000."],
    ["WV","West Virginia",6,""],
    ["WI","Wisconsin",5,"Plus county rate in most counties."],
    ["WY","Wyoming",4,"Plus local rates."]
  ];

    var STATE = {};
    STATES.forEach(function (s) { STATE[s[0]] = { code: s[0], name: s[1], rate: s[2], note: s[3], rule: s[4] || null }; });

    var AFFORD_ON = false; // "What can I afford?" tab, switched off for now
    var TERMS = [36, 48, 60, 72, 84];
    // "Check your own salary" under "You should earn at least" is switched off (owner's request, 5 Dec 2026).
    // Set to true and remove `hidden` from #stb-r-check to bring it back.
    var SALARY_ON = false;
    // The Safe / Stretch / Tight / Risky box and "Count against your income" under the share slider are
    // switched off too (owner's request, 5 Dec 2026); the tool always counts the total cost to own.
    // Set to true and remove `hidden` from #stb-r-status and #stb-r-basis to bring them back.
    var SHARE_EXTRAS_ON = false;
    // "Oh, you really want to stretch it?": your own loan length and share of income, typed by hand
    var OWN = { term: [6, 120], pct: [1, 100] };
    var SHARES = [8, 10, 12, 15, 20];
    var UNIT = { year: 1, month: 12, hour: 2080 };
    var UNIT_TEXT = { year: "a year", month: "a month", hour: "an hour" };
    var DEFAULTS = {
      price: 35000, down: 5000, downMode: "usd", fees: 1000, state: "TX", stateRate: 6.25, localRate: 0, roll: true,
      apr: 6.5, term: 60, miles: 12000, mpg: 28, gas: 3.75, ins: 180, maint: 100,
      pct: 10, basis: "total", income: "", incUnit: "year", runUnit: "month"
    };

    function $(id) { return document.getElementById(id.indexOf("stb") === 0 ? id : "stb-" + id); }
    function visible() { return root.isConnected && root.offsetParent !== null; }
    function $$(sel) { return Array.prototype.slice.call(root.querySelectorAll(sel)); }

    /* ---------- number helpers ---------- */
    function num(v) {
      var n = parseFloat(String(v).replace(/[^0-9.\-]/g, ""));
      return isFinite(n) ? n : 0;
    }
    function r2(n) { return Math.round(n * 100) / 100; }
    function money(n) {
      if (!isFinite(n)) n = 0;
      return (n < -0.5 ? "−" : "") + "$" + Math.abs(Math.round(n)).toLocaleString("en-US");
    }
    function cents(n) {
      if (!isFinite(n)) n = 0;
      return (n < -0.005 ? "−" : "") + "$" + Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    function moneyK(n) {
      if (!isFinite(n)) n = 0;
      if (n >= 1e6) return "$" + (n / 1e6).toFixed(2).replace(/0$/, "") + "M";
      if (n >= 1e4) return "$" + (n / 1e3).toFixed(1) + "K";
      return money(n);
    }
    function intText(n) { return Math.round(n).toLocaleString("en-US"); }
    function pctText(n) { return (Math.round(n * 10) / 10).toLocaleString("en-US") + "%"; }
    function rateText(n) { return (Math.round(n * 10000) / 10000).toLocaleString("en-US", { maximumFractionDigits: 4 }) + "%"; }
    function fmtField(el) {
      if (el.value.trim() === "") return;
      var n = num(el.value), f = el.getAttribute("data-fmt");
      if (f === "money") el.value = n.toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
      else if (f === "cents") el.value = n.toFixed(2);
      else if (f === "int") el.value = Math.round(n).toLocaleString("en-US");
      else el.value = String(Math.round(n * 1000) / 1000);
    }
    function setField(id, n) { var el = $(id); el.value = (n === "" || n == null) ? "" : String(n); fmtField(el); }
    function setHTML(el, html) { if (el._html !== html) { el.innerHTML = html; el._html = html; } }
    function withV(v, over) {
      var x = {}, k;
      for (k in v) x[k] = v[k];
      for (k in over) x[k] = over[k];
      return x;
    }

    /* ---------- the math (pure) ---------- */
    function stateRateFor(v, price) {
      var st = STATE[v.state];
      if (st && st.rule === "ct" && !v.rateEdited) return price > 50000 ? 7.75 : 6.35;
      return v.stateRate;
    }
    function taxParts(v, price) {
      var st = STATE[v.state];
      var rate = stateRateFor(v, price);
      var raw = r2(price * rate / 100);
      var capped = !!(st && st.rule === "sc" && raw > 500);
      var stateTax = capped ? 500 : raw;
      var localTax = r2(price * v.localRate / 100);
      return { rate: rate, raw: raw, capped: capped, stateTax: stateTax, localTax: localTax, total: Math.max(0, r2(stateTax + localTax)) };
    }
    function paymentFor(principal, apr, n) {
      if (principal <= 0 || n <= 0) return 0;
      var r = apr / 100 / 12;
      if (r === 0) return principal / n;
      return principal * r / (1 - Math.pow(1 + r, -n));
    }
    function calc(v) {
      var P = v.price;
      var t = taxParts(v, P), tax = t.total;
      var owed = v.roll ? P + tax + v.fees : P;
      var downWanted = v.downMode === "pct" ? r2(P * v.downPct / 100) : v.down;
      var down = Math.min(Math.max(0, downWanted), owed);
      var financed = r2(Math.max(0, owed - down));
      var upfront = r2(v.roll ? down : down + tax + v.fees);
      var pay = r2(paymentFor(financed, v.apr, v.term));
      var gas = v.mpg > 0 ? r2((v.miles / 12) / v.mpg * v.gas) : 0;
      var running = r2(gas + v.ins + v.maint);
      var total = r2(pay + running);
      var counted = v.basis === "payment" ? pay : total;
      var needMonthly = r2(counted / (v.pct / 100));
      var needYearly = r2(needMonthly * 12);
      var totalPaid = r2(pay * v.term);
      var interest = r2(Math.max(0, totalPaid - financed));
      return {
        price: P, t: t, tax: tax, down: down, financed: financed, upfront: upfront, pay: pay, gas: gas,
        running: running, total: total, counted: counted, needMonthly: needMonthly, needYearly: needYearly,
        hourly: r2(needYearly / 2080), totalPaid: totalPaid, interest: interest,
        allIn: r2(P + tax + v.fees + interest)
      };
    }
    /* Highest price whose counted monthly cost fits the budget (binary search handles caps, thresholds and % down). */
    function maxPrice(v, monthlyBudget) {
      if (calc(withV(v, { price: 0 })).counted > monthlyBudget) return -1;
      var lo = 0, hi = 5e6;
      if (calc(withV(v, { price: hi })).counted <= monthlyBudget) return hi;
      for (var i = 0; i < 60; i++) {
        var mid = (lo + hi) / 2;
        if (calc(withV(v, { price: mid })).counted <= monthlyBudget) lo = mid; else hi = mid;
      }
      return lo;
    }
    /* Run it backwards: pay → 10% budget → most to spend on the payment → most car. */
    function afford(v) {
      if (!(v.income > 0)) return null;
      var monthly = r2(v.income / 12);
      var budget = r2(monthly * v.pct / 100);
      var c0 = calc(withV(v, { price: 0 }));
      var maxPay = r2(Math.max(0, v.basis === "payment" ? budget : budget - c0.running));
      var mp = maxPrice(v, budget);
      var price = mp < 0 ? 0 : Math.floor(mp / 100) * 100;
      var ca = calc(withV(v, { price: price }));
      var r = v.apr / 100 / 12;
      var maxLoan = maxPay <= 0 ? 0 : r2(r === 0 ? maxPay * v.term : maxPay * (1 - Math.pow(1 + r, -v.term)) / r);
      return {
        yearly: v.income, monthly: monthly, budget: budget, gas: c0.gas, running: c0.running, maxPay: maxPay,
        ok: mp >= 0 && maxPay > 0 && price > 0, price: price, ca: ca, otd: r2(price + ca.tax + v.fees), maxLoan: maxLoan
      };
    }
    /* Year-by-year split of each payment into interest and principal. */
    function amortize(financed, apr, n, pay) {
      var r = apr / 100 / 12, bal = financed, years = [], y = null;
      for (var m = 1; m <= n && financed > 0; m++) {
        var intr = r2(bal * r);
        var prin = m === n ? bal : Math.min(bal, r2(pay - intr));
        bal = r2(Math.max(0, bal - prin));
        if ((m - 1) % 12 === 0) { y = { year: years.length + 1, paid: 0, interest: 0, principal: 0, balance: 0 }; years.push(y); }
        y.paid += intr + prin; y.interest += intr; y.principal += prin; y.balance = bal;
      }
      return years;
    }
    // Loan lengths for the tables: the five usual ones, plus your own if you typed another
    function termList(v) { return TERMS.indexOf(v.term) < 0 ? TERMS.concat([v.term]).sort(function (a, b) { return a - b; }) : TERMS; }
    function yearsText(n) {
      var y = n / 12, t = n % 12 ? String(Math.round(y * 10) / 10) : String(y);
      return t + (t === "1" ? " year" : " years");
    }
    function compare(v) {
      return termList(v).map(function (n) {
        var x = calc(withV(v, { term: n }));
        var x10 = calc(withV(v, { term: n, pct: 10 }));
        return { n: n, pay: x.pay, interest: x.interest, need10: x10.needYearly };
      });
    }
    function downEffect(v, c) {
      var cp = calc(withV(v, { downMode: "usd", down: c.down + 1000 }));
      return { saved: r2(c.interest - cp.interest), drop: r2(c.pay - cp.pay) };
    }
    var COL = { red: "#AD0304", ctx: "#6B6E73" };

    /* ---------- the math, written out ---------- */
    function borrowLine(v, c) {
      return v.roll
        ? cents(c.price) + " price + " + cents(c.tax) + " tax + " + cents(v.fees) + " fees − " + cents(c.down) + " down = <b>" + cents(c.financed) + "</b>"
        : cents(c.price) + " price − " + cents(c.down) + " down = <b>" + cents(c.financed) + "</b>";
    }
    function mathParts(v, c) {
      var t = c.t, out = [];
      var tax = "State tax: " + cents(v.price) + " × " + rateText(t.rate) + " = " + (t.capped ? cents(t.raw) + ", capped at " + cents(500) : "<b>" + cents(t.stateTax) + "</b>");
      if (v.localRate > 0 || t.capped) {
        if (v.localRate > 0) tax += "<br>Local tax: " + cents(v.price) + " × " + rateText(v.localRate) + " = " + cents(t.localTax);
        tax += "<br>Sales tax = <b>" + cents(c.tax) + "</b>";
      }
      out.push({ id: "tax", k: "Sales tax", html: tax });

      var b = (v.downMode === "pct" ? "Down payment: " + cents(v.price) + " × " + rateText(v.downPct) + " = " + cents(c.down) + "<br>" : "") + borrowLine(v, c);
      if (!v.roll) b += "<br>Due at signing: " + cents(c.down) + " down + " + cents(c.tax) + " tax + " + cents(v.fees) + " fees = <b>" + cents(c.upfront) + "</b>";
      out.push({ id: "borrow", k: "Amount borrowed", html: b });

      var p;
      if (c.financed <= 0) p = "Nothing to borrow, so no payment.";
      else if (v.apr === 0) p = "No interest: " + cents(c.financed) + " ÷ " + v.term + " months = <b>" + cents(c.pay) + "</b>";
      else p = "Monthly rate r = " + rateText(v.apr) + " ÷ 12 = " + rateText(v.apr / 12) +
        "<br>Payment = " + cents(c.financed) + " × r ÷ (1 − (1 + r)<sup>−" + v.term + "</sup>) = <b>" + cents(c.pay) + "</b>";
      out.push({ id: "pay", k: "Monthly payment", html: p });

      out.push({ id: "gas", k: "Gas", html: v.mpg > 0
        ? intText(v.miles) + " miles ÷ 12 months ÷ " + (Math.round(v.mpg * 10) / 10) + " mpg × " + cents(v.gas) + " a gallon = <b>" + cents(c.gas) + "</b> a month" +
          "<br>" + cents(c.gas) + " × 12 = <b>" + cents(c.gas * 12) + "</b> a year"
        : "Add your mpg to work out gas." });

      out.push({ id: "total", k: "Total cost to own", html: cents(c.pay) + " payment + " + cents(c.gas) + " gas + " + cents(v.ins) + " insurance + " + cents(v.maint) + " maintenance = <b>" + cents(c.total) + "</b> a month" });

      out.push({ id: "earn", k: "Income needed", html: cents(c.counted) + (v.basis === "payment" ? " payment" : " cost to own") + " ÷ " + v.pct + "% = <b>" + cents(c.needMonthly) + "</b> a month" +
        "<br>" + cents(c.needMonthly) + " × 12 = <b>" + cents(c.needYearly) + "</b> a year" +
        "<br>" + cents(c.needYearly) + " ÷ 2,080 work hours = <b>" + cents(c.hourly) + "</b> an hour",
        note: "The classic 10% rule: 10% of monthly / annual income over the lifetime of the loan." });

      out.push({ id: "interest", k: "Interest", html: c.financed > 0
        ? cents(c.pay) + " × " + v.term + " payments = " + cents(c.totalPaid) + " paid<br>" + cents(c.totalPaid) + " − " + cents(c.financed) + " borrowed = <b>" + cents(c.interest) + "</b> interest"
        : "Nothing borrowed, so no interest." });
      return out;
    }
    function affordMath(v, a) {
      var out = [], unit = state.incUnit, entered = a.yearly / UNIT[unit];
      var inc = unit === "hour" ? cents(entered) + " an hour × 2,080 work hours = <b>" + cents(a.yearly) + "</b> a year<br>"
        : unit === "month" ? cents(entered) + " a month × 12 = <b>" + cents(a.yearly) + "</b> a year<br>" : "";
      out.push({ id: "income", k: "Your pay", html: inc + cents(a.yearly) + " ÷ 12 = <b>" + cents(a.monthly) + "</b> a month" });

      var pay = cents(a.monthly) + " × " + v.pct + "% = <b>" + cents(a.budget) + "</b> car budget<br>" + (v.basis === "payment"
        ? "Payment only, so the whole budget goes to the payment: <b>" + cents(a.maxPay) + "</b>"
        : cents(a.budget) + " − " + cents(a.gas) + " gas − " + cents(v.ins) + " insurance − " + cents(v.maint) + " maintenance = <b>" + cents(a.maxPay) + "</b> for the payment");
      out.push({ id: "a-pay", k: "Most to pay each month", html: pay });

      var pr;
      if (!a.ok) pr = "Nothing is left for a payment at this share.";
      else {
        var r = v.apr / 100 / 12;
        pr = (r === 0 ? "No interest: most you can borrow = " + cents(a.maxPay) + " × " + v.term + " = <b>" + cents(a.maxLoan) + "</b>"
          : "Monthly rate r = " + rateText(v.apr) + " ÷ 12 = " + rateText(v.apr / 12) + "<br>Most you can borrow = " + cents(a.maxPay) + " × (1 − (1 + r)<sup>−" + v.term + "</sup>) ÷ r = <b>" + cents(a.maxLoan) + "</b>") +
          "<br>Highest price that fits, rounded down to $100: <b>" + money(a.price) + "</b>" +
          "<br>Check: " + borrowLine(withV(v, { price: a.price }), a.ca) + " borrowed, a " + cents(a.ca.pay) + " payment";
      }
      out.push({ id: "a-price", k: "Most car it buys", html: pr });
      return out;
    }

    /* ---------- reading the form ---------- */
    var state = { mode: "earn", term: DEFAULTS.term, basis: DEFAULTS.basis, rateEdited: false, downMode: "usd", incUnit: "year",
                 runUnit: "month", run: { miles: DEFAULTS.miles, ins: DEFAULTS.ins, maint: DEFAULTS.maint },
                 termOwn: false, pctOwn: false };
    function read() {
      var price = Math.max(0, num($("price").value));
      var downRaw = Math.max(0, num($("down").value));
      var pct = state.downMode === "pct";
      return {
        price: price,
        downMode: state.downMode,
        downPct: pct ? downRaw : 0,
        down: pct ? r2(price * downRaw / 100) : downRaw,
        fees: Math.max(0, num($("fees").value)),
        state: $("state").value,
        stateRate: Math.max(0, num($("stateRate").value)),
        localRate: Math.max(0, num($("localRate").value)),
        rateEdited: state.rateEdited,
        roll: $("roll").checked,
        apr: Math.max(0, num($("apr").value)),
        term: state.termOwn ? ownTerm().n : state.term,
        miles: runRead("miles"),
        mpg: Math.max(0, num($("mpg").value)),
        gas: Math.max(0, num($("gas").value)),
        ins: runRead("ins"),
        maint: runRead("maint"),
        pct: state.pctOwn ? ownPct().n : Math.min(20, Math.max(5, num($("pct").value) || 10)),
        basis: state.mode === "earn" && !SHARE_EXTRAS_ON ? "total" : state.basis,
        income: state.mode === "earn" && !SALARY_ON ? 0 : Math.max(0, num($("income").value))
      };
    }
    /* The car the lower sections describe: the car you entered, or in "What can I afford?" the most car you can afford. */
    function effective(v, a) {
      if (state.mode === "afford" && !(v.price > 0) && a && a.ok) return withV(v, { price: a.price });
      return v;
    }

    /* ---------- animated numbers ---------- */
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function show(el, value, f) {
      f = f || money;
      var from = el._v == null ? value : el._v;
      el._v = value;
      if (reduce || Math.abs(value - from) < 0.5) { el.textContent = f(value); return; }
      var t0 = null, dur = 320;
      cancelAnimationFrame(el._raf);
      function step(t) {
        if (t0 === null) t0 = t;
        var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        el.textContent = f(from + (value - from) * e);
        if (k < 1) el._raf = requestAnimationFrame(step);
      }
      el._raf = requestAnimationFrame(step);
    }
    function setPill(el, kind, text) {
      el.className = "stb-pill stb-pill--" + kind + (el.classList.contains("js-status-pill") ? " js-status-pill" : "");
      el.textContent = text;
    }
    function verdict(v, c) {
      if (!(v.income > 0)) return null;
      var monthlyIncome = v.income / 12;
      var share = c.counted / monthlyIncome * 100;
      var what = v.basis === "payment" ? "car payment" : "total cost to own";
      var kind = share <= Math.min(10, v.pct) ? ["active", "Safe to buy"] : share <= v.pct ? ["outline", "A stretch"] : ["accent", "Over your limit"];
      var mp = maxPrice(v, monthlyIncome * v.pct / 100);
      return {
        kind: kind[0], label: kind[1], share: share,
        text: "This car's " + what + " is " + pctText(share) + " of your monthly income (" + money(monthlyIncome) + "). Your limit is " + v.pct + "%.",
        max: mp < 0
          ? "At " + v.pct + "%, gas, insurance and maintenance alone use up your budget. Try lower running costs or a higher share."
          : "At " + v.pct + "%, the most car you can afford with these numbers is about " + money(Math.floor(mp / 100) * 100) + "."
      };
    }
    function downRule(ve, c) {
      var P = ve.price;
      if (!(P > 0)) return { rule: AFFORD_ON ? "Add a price, or your pay in “What can I afford?”, to see your numbers." : "Add a price to see your numbers.", per: "" };
      var r20 = P * 0.2, r10 = P * 0.1, have = c.down / P * 100, rule;
      var lead = "On a " + money(P) + " car, 20% is <b>" + money(r20) + "</b> and 10% is <b>" + money(r10) + "</b>. ";
      if (have >= 19.95) rule = lead + "Your " + money(c.down) + " is " + pctText(have) + ", which meets the 20% mark.";
      else if (have >= 9.95) rule = lead + "Your " + money(c.down) + " is " + pctText(have) + ": enough for a used car, " + money(r20 - c.down) + " short of 20% for a new one.";
      else rule = lead + "Your " + money(c.down) + " is " + pctText(have) + ", under both marks. " + money(r10 - c.down) + " more gets you to 10%.";
      var d = downEffect(ve, c), per;
      if (c.financed <= 0) per = "You're not borrowing anything, so there's no interest to save.";
      else if (ve.apr === 0) per = "At 0% APR, each extra $1,000 down lowers the payment by <b>" + money(d.drop) + " a month</b> but saves no interest.";
      else per = "Each extra $1,000 down saves about <b>" + money(d.saved) + " in interest</b> and lowers the payment by <b>" + money(d.drop) + " a month</b> on this loan.";
      return { rule: rule, per: per, effect: d };
    }

    /* ---------- render ---------- */
    function render() {
      var v = read();
      var st = STATE[v.state];

      // Connecticut switches rate at $50,000 unless the person typed their own
      if (st && st.rule === "ct" && !state.rateEdited) {
        var cr = stateRateFor(v, v.price);
        if (num($("stateRate").value) !== cr && document.activeElement !== $("stateRate")) { setField("stateRate", cr); v.stateRate = cr; }
      }

      var a = state.mode === "afford" ? afford(v) : null;
      var ve = effective(v, a);
      var c = calc(ve);

      // hints
      if (state.downMode === "pct") {
        $("down-hint").innerHTML = ve.price > 0 ? "= <strong>" + money(c.down) + "</strong>" + (ve !== v ? " on the most car you can afford" : "") : "of the car's price";
      } else {
        $("down-hint").innerHTML = ve.price > 0 ? "<strong>" + pctText(c.down / ve.price * 100) + "</strong> of the price" : "&nbsp;";
      }
      var dr = downRule(ve, c);
      $("down-rule").innerHTML = dr.rule;
      $("down-per1k").innerHTML = dr.per || "&nbsp;";
      $("state-note").textContent = st ? (st.note || "State base rate for vehicle purchases.") : "";
      // Running costs: the boxes show the unit you picked (Monthly or Yearly); the line under each shows the other one
      var yr = state.runUnit === "year", other = yr ? " a month" : " a year";
      setHTML($("miles-hint"), "<strong>" + intText(yr ? v.miles / 12 : v.miles) + "</strong> miles" + other);
      setHTML($("gas-hint"), v.mpg > 0 ? (yr ? "<strong>" + money(c.gas * 12) + "</strong> a year in gas, <strong>" + money(c.gas) + "</strong> a month"
                                              : "<strong>" + money(c.gas) + "</strong> a month in gas, <strong>" + money(c.gas * 12) + "</strong> a year") : "Enter your mpg");
      setHTML($("ins-hint"), '<span class="stb-alt"><strong>' + money(yr ? v.ins : v.ins * 12) + "</strong>" + other + "</span>Get a real quote for this car if you can");
      setHTML($("maint-hint"), '<span class="stb-alt"><strong>' + money(yr ? v.maint : v.maint * 12) + "</strong>" + other + "</span>Oil, tires, brakes and repairs, averaged");
      var ot = state.termOwn ? ownTerm() : null;
      $("term-hint").textContent = ot && ot.msg ? ot.msg : yearsText(v.term);
      $("term-hint").classList.toggle("is-warn", !!(ot && ot.msg));
      var yearly = v.income;
      $("rinc-hint").textContent = yearly > 0
        ? [state.incUnit !== "year" ? money(yearly) + " a year" : null, state.incUnit !== "month" ? money(yearly / 12) + " a month" : null, state.incUnit !== "hour" ? cents(yearly / 2080) + " an hour (40 hrs a week)" : null].filter(Boolean).join(" · ")
        : "Your salary, or your hourly wage";

      renderShare(v);
      if (state.mode === "earn") renderEarn(v, c); else renderAfford(v, a);
      renderInterest(ve, c, v, a);

      var parts = mathParts(ve, c), byId = {};
      parts.forEach(function (m) {
        byId[m.id] = m;
        var el = $("m-" + m.id);
        if (el) el.innerHTML = '<span class="stb-math-k">The math: ' + m.k.toLowerCase() + '</span>' + m.html +
          (m.note ? '<span class="stb-math-note">' + m.note + '</span>' : '');
      });
      $("m-pay-r").innerHTML = '<span class="stb-math-k">The math: car payment</span>' + byId.borrow.html + '<br>' + byId.pay.html;
      if (a) affordMath(v, a).forEach(function (m) {
        var el = $("m-" + m.id);
        if (el) el.innerHTML = '<span class="stb-math-k">The math: ' + m.k.toLowerCase() + '</span>' + m.html;
      });
      else ["m-income", "m-a-pay", "m-a-price"].forEach(function (id) { $(id).innerHTML = '<span class="stb-math-k">The math</span>Enter your pay to see it worked out.'; });

      // mobile bar
      if (state.mode === "earn") {
        $("bar-k1").textContent = "Car payment"; $("bar-v1").textContent = money(c.pay) + "/mo";
        $("bar-k2").textContent = "Earn at least"; $("bar-v2").textContent = moneyK(c.needYearly) + "/yr";
      } else {
        $("bar-k1").textContent = "Ask for"; $("bar-v1").textContent = a ? money(a.maxPay) + "/mo" : "—";
        $("bar-k2").textContent = "Car up to"; $("bar-v2").textContent = a ? moneyK(a.price) : "—";
      }
      placePop();
    }

    function renderShare(v) {
      var p = v.pct;
      $$(".js-range").forEach(function (el) {
        if (state.pctOwn) return;
        if (num(el.value) !== p) el.value = p; el.style.setProperty("--fill", ((p - 5) / 15 * 100) + "%");
      });
      var op = state.pctOwn ? ownPct() : null, ph = $("pct-hint");
      ph.hidden = !(op && op.msg); ph.textContent = op && op.msg ? op.msg : "";
      $$(".js-pct").forEach(function (el) { el.textContent = p + "%"; });
      var s = p <= 10 ? ["active", "Safe", ""]
        : p <= 15 ? ["outline", "Stretch", "Doable if the rest of your budget is lean."]
        : p <= 20 ? ["accent", "Tight", "Little room for savings, rent or surprises."]
        : ["accent", "Risky", "Well past the usual limits, with little left for rent, savings or surprises."];
      $$(".js-status-pill").forEach(function (el) { setPill(el, s[0], s[1]); });
      $$(".js-status-text").forEach(function (el) { el.textContent = s[2]; });
      $$(".js-basis").forEach(function (g) {
        Array.prototype.forEach.call(g.querySelectorAll("button"), function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-v") === v.basis)); });
      });
      root.classList.toggle("basis-payment", v.basis === "payment");
    }

    function renderEarn(v, c) {
      show($("r-pay"), c.pay);
      $("r-loan").textContent = c.financed > 0
        ? v.term + " months at " + rateText(v.apr) + " APR on " + money(c.financed) + " borrowed"
        : "Nothing left to borrow";
      show($("r-row-pay"), c.pay);
      show($("r-row-gas"), c.gas);
      show($("r-row-ins"), v.ins);
      show($("r-row-maint"), v.maint);
      show($("r-total"), c.total, function (n) { return money(n) + "/mo"; });
      [["b-pay", c.pay], ["b-gas", c.gas], ["b-ins", v.ins], ["b-maint", v.maint]].forEach(function (p) {
        $(p[0]).style.width = (c.total > 0 ? Math.min(100, p[1] / c.total * 100) : 0) + "%";
      });
      show($("r-month"), c.needMonthly);
      show($("r-year"), c.needYearly);
      $("r-hourly").textContent = "About " + money(c.hourly) + " an hour at 40 hours a week, before taxes. "
        + (v.basis === "payment" ? "Based on the car payment alone." : "Based on the total cost to own.");
      var vd = verdict(v, c);
      $("r-verdict").hidden = !vd;
      if (vd) {
        setPill($("r-verdict-pill"), vd.kind, vd.label);
        $("r-verdict-text").textContent = vd.text;
        $("r-verdict-max").textContent = vd.max;
        var fill = $("r-meter-fill");
        var sc = v.pct > 20 ? Math.ceil(v.pct * 1.25 / 5) * 5 : 25;
        fill.style.width = Math.min(100, vd.share / sc * 100) + "%";
        fill.style.background = vd.kind === "active" ? "#000" : vd.kind === "outline" ? COL.ctx : COL.red;
        $("r-meter-t10").style.left = (10 / sc * 100) + "%";
        var tl = $("r-meter-tl");
        tl.hidden = v.pct === 10;
        tl.style.left = (v.pct / sc * 100) + "%";
        tl.querySelector("span").textContent = v.pct + "% limit";
      }
      show($("r-upfront"), c.upfront);
      show($("r-tax"), c.tax);
      show($("r-interest"), c.interest);
      show($("r-all"), c.allIn);
    }

    function carCheck(v, a) {
      if (!(v.price > 0) || !a) return null;
      var c = calc(v), vd = verdict(v, c), gap = r2(c.counted - a.budget);
      return {
        c: c, vd: vd,
        text: "A " + money(v.price) + " car comes to " + money(c.pay) + " a month" + (v.basis === "payment" ? "" : ", or " + money(c.total) + " a month to own") + ". That's " + pctText(vd.share) + " of your income.",
        gap: gap > 0.5 ? "That's " + money(gap) + " a month over your budget. Something closer to " + money(a.price) + " fits."
          : "That leaves " + money(-gap) + " a month to spare in your budget."
      };
    }

    function renderAfford(v, a) {
      $("a-empty").hidden = !!a;
      $("a-body").hidden = !a;
      if (!a) return;
      show($("a-budget"), a.budget);
      $("a-budget-sub").textContent = v.pct + "% of " + money(a.monthly) + " a month (" + money(a.yearly) + " a year)";
      show($("a-row-budget"), a.budget);
      $("a-row-gas").textContent = money(-a.gas);
      $("a-row-ins").textContent = money(-v.ins);
      $("a-row-maint").textContent = money(-v.maint);
      show($("a-row-left"), a.maxPay, function (n) { return money(n) + "/mo"; });
      show($("a-maxpay"), a.maxPay);
      show($("a-price"), a.price);
      if (a.ok) {
        $("a-maxpay-sub").textContent = "On a " + v.term + "-month loan at " + rateText(v.apr) + " APR or lower, with tax and fees included.";
        $("a-price-sub").textContent = "About " + money(a.otd) + " out the door with tax and fees. With " + money(a.ca.down) + " down you'd borrow " + money(a.ca.financed) + " and pay " + money(a.ca.pay) + " a month.";
      } else {
        $("a-maxpay-sub").textContent = "Gas, insurance and maintenance use up the whole budget at this share.";
        $("a-price-sub").textContent = "Lower the running costs, raise the share, or count the payment only.";
      }
      show($("a-otd"), a.ok ? a.otd : 0);
      show($("a-loan"), a.maxLoan);
      show($("a-upfront"), a.ok ? a.ca.upfront : 0);
      show($("a-interest"), a.ok ? a.ca.interest : 0);

      var ck = carCheck(v, a);
      $("a-check").hidden = !ck;
      if (ck) {
        setPill($("a-check-pill"), ck.vd.kind, ck.vd.label);
        $("a-check-text").textContent = ck.text;
        $("a-check-gap").textContent = ck.gap;
      }

      // buying range tables
      var t = '<thead><tr><th scope="col">Length</th><th scope="col">Car up to</th><th scope="col">Out the door</th><th scope="col">Interest</th></tr></thead><tbody>';
      termList(v).forEach(function (n) {
        var x = afford(withV(v, { term: n })), sel = n === v.term;
        t += '<tr class="is-click' + (sel ? ' is-sel' : '') + '" data-n="' + n + '" tabindex="0" aria-label="Switch to ' + n + ' months">' +
          '<td>' + n + ' mo' + (sel ? '<span class="stb-tag">Yours</span>' : '') + '</td><td>' + money(x.ok ? x.price : 0) + '</td><td>' + money(x.ok ? x.otd : 0) + '</td><td>' + money(x.ok ? x.ca.interest : 0) + '</td></tr>';
      });
      setHTML($("a-terms"), t + '</tbody>');
      var list = SHARES.indexOf(v.pct) < 0 ? SHARES.concat([v.pct]).sort(function (x, y) { return x - y; }) : SHARES;
      var s = '<thead><tr><th scope="col">Share</th><th scope="col">Budget</th><th scope="col">Payment</th><th scope="col">Car up to</th></tr></thead><tbody>';
      list.forEach(function (p) {
        var x = afford(withV(v, { pct: p })), sel = p === v.pct;
        s += '<tr class="is-click' + (sel ? ' is-sel' : '') + '" data-pct="' + p + '" tabindex="0" aria-label="Use ' + p + '% of income">' +
          '<td>' + p + '%' + (p === 10 ? ' <span style="font-weight:600;opacity:.75">safe</span>' : '') + (sel ? '<span class="stb-tag">Yours</span>' : '') + '</td><td>' + money(x.budget) + '/mo</td><td>' + money(x.maxPay) + '/mo</td><td>' + money(x.ok ? x.price : 0) + '</td></tr>';
      });
      setHTML($("a-shares"), s + '</tbody>');
    }

    function renderInterest(ve, c, v, a) {
      if (state.mode === "afford") {
        $("i-basis").textContent = v.price > 0 ? "Based on the car you have in mind, " + money(v.price) + "."
          : a && a.ok ? "Based on the most car you can afford, " + money(a.price) + ". Add a price above to see a specific car."
          : "Enter your pay to see the interest on the car you can afford.";
      }
      show($("i-total"), c.interest);
      $("i-sub").textContent = c.financed > 0
        ? "On " + money(c.financed) + " borrowed at " + rateText(ve.apr) + " APR over " + ve.term + " months (" + yearsText(ve.term) + ")."
        : "Nothing borrowed, so no interest.";
      var whole = c.financed + c.interest;
      $("i-bar-p").style.width = whole > 0 ? (c.financed / whole * 100) + "%" : "0";
      $("i-bar-i").style.width = whole > 0 ? (c.interest / whole * 100) + "%" : "0";
      $("i-principal").textContent = money(c.financed);
      $("i-interest").textContent = money(c.interest);
      show($("i-paid"), c.totalPaid);
      $("i-per").textContent = c.financed > 0 ? cents(c.totalPaid / c.financed) : "$0.00";
      var up = calc(withV(ve, { apr: ve.apr + 1 }));
      $("i-plus1").textContent = money(up.interest - c.interest);
      $("i-down1k").textContent = money(downEffect(ve, c).saved);

      var cmpRows = compare(ve);
      var h = '<thead><tr><th scope="col">Length</th><th scope="col">Payment</th><th scope="col">Interest</th><th scope="col">Income at 10%</th></tr></thead><tbody>';
      cmpRows.forEach(function (r) {
        var sel = r.n === ve.term;
        h += '<tr class="is-click' + (sel ? ' is-sel' : '') + '" data-n="' + r.n + '" tabindex="0" aria-label="Switch to ' + r.n + ' months">' +
          '<td>' + r.n + ' mo' + (sel ? '<span class="stb-tag">Yours</span>' : '') + '</td><td>' + money(r.pay) + '/mo</td><td>' + money(r.interest) + '</td><td>' + money(r.need10) + '/yr</td></tr>';
      });
      setHTML($("i-compare"), h + '</tbody>');

      var y = '<thead><tr><th scope="col">Year</th><th scope="col">Paid</th><th scope="col">Interest</th><th scope="col">Toward the car</th><th scope="col">Still owed</th></tr></thead><tbody>';
      var years = amortize(c.financed, ve.apr, ve.term, c.pay);
      if (!years.length) y += '<tr><td colspan="5">Nothing borrowed.</td></tr>';
      years.forEach(function (r) {
        y += '<tr><td>' + r.year + '</td><td>' + money(r.paid) + '</td><td>' + money(r.interest) + '</td><td>' + money(r.principal) + '</td><td>' + money(r.balance) + '</td></tr>';
      });
      setHTML($("i-years"), y + '</tbody>');

    }



    /* ---------- printable reports ---------- */
    function rpHead(title) {
      var logoEl = document.querySelector(".stb-logo");
      var date = new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
      return '<div class="rp-head">' + (logoEl ? logoEl.outerHTML : "") + '<div class="rp-head-r"><b>' + title + '</b>' + date + ' · roadstarjournal.com</div></div>';
    }
    function kpi(label, val, sub, cls) { return '<div' + (cls ? ' class="' + cls + '"' : '') + '><span>' + label + '</span><b>' + val + '</b><em>' + sub + '</em></div>'; }
    function kv(rows) {
      return '<table class="rp-kv"><tbody>' + rows.map(function (r) {
        return '<tr' + (r[2] ? ' class="' + r[2] + '"' : '') + '><td>' + r[0] + '</td><td>' + r[1] + '</td></tr>';
      }).join("") + '</tbody></table>';
    }

    function rpFoot() {
      return '<div class="rp-foot"><p>Estimates only, not financial advice; your real rate, taxes and insurance depend on your credit, car and location. Income is before taxes. Rules of thumb: a car\'s whole cost at or under 10% of monthly / annual income over the lifetime of the loan; 20% down on a new car, 10% on a used one. State tax rates are base vehicle rates checked November 2026; local taxes may apply.</p></div>';
    }
    function downText(v, c) { return money(c.down) + " down" + (v.downMode === "pct" ? " (" + rateText(v.downPct) + ")" : ""); }

    function buildEarnReport(v) {
      var c = calc(v), c10 = calc(withV(v, { pct: 10 })), st = STATE[v.state];
      var vd = verdict(v, c), notes = [];
      if (v.pct !== 10) notes.push("At the " + v.pct + "% share you picked, you'd need <b>" + money(c.needYearly) + "</b> a year (" + money(c.needMonthly) + " a month).");
      if (vd) notes.push(vd.text + " " + vd.max);
      var note = notes.length ? '<div class="rp-note">' + (vd ? '<span class="stb-pill stb-pill--' + vd.kind + '">' + vd.label + '</span>' : '') + '<div>' + notes.join("<br>") + '</div></div>' : '';
      var de = downEffect(v, c);

      var yours = kv([
        ["Price of the car", money(v.price)],
        ["Down payment", money(c.down) + (v.price > 0 ? " (" + pctText(c.down / v.price * 100) + ")" : "")],
        ["Down payment rule", "20% new: " + money(v.price * 0.2) + " · 10% used: " + money(v.price * 0.1)],
        ["Fees", money(v.fees)],
        ["State", (st ? st.name : v.state) + ", " + rateText(c.t.rate) + (c.t.capped ? " (capped at $500)" : "")],
        ["Local tax", rateText(v.localRate)],
        ["Sales tax", money(c.tax)],
        ["Taxes and fees", v.roll ? "Rolled into the loan" : "Paid up front"],
        ["Interest rate (APR)", rateText(v.apr)],
        ["Loan length", v.term + " months"],
        ["Miles a year", intText(v.miles)],
        ["Fuel economy", (Math.round(v.mpg * 10) / 10) + " mpg"],
        ["Gas price", cents(v.gas) + " a gallon"],
        ["Insurance", money(v.ins) + " a month (" + money(v.ins * 12) + " a year)"],
        ["Maintenance", money(v.maint) + " a month (" + money(v.maint * 12) + " a year)"]
      ]);
      var monthly = kv([
        ["Car payment", money(c.pay)], ["Gas", money(c.gas)], ["Insurance", money(v.ins)], ["Maintenance", money(v.maint)],
        ["Total cost to own", money(c.total) + " a month", "rp-total"]
      ]);
      var incRows = [
        ["At 10%, a month", money(c10.needMonthly)],
        ["At 10%, a year", money(c10.needYearly), "rp-red"],
        ["At 10%, an hour (40 hrs a week)", money(c10.hourly)]
      ];
      if (v.pct !== 10) incRows.push(["At your " + v.pct + "% share, a year", money(c.needYearly)]);
      incRows.push(["Counted against income", v.basis === "payment" ? "Car payment only" : "Total cost to own"]);
      if (v.income > 0) incRows.push(["Your salary", money(v.income) + " a year"]);

      var whole = c.financed + c.interest, pp = whole > 0 ? c.financed / whole * 100 : 0;
      var years = amortize(c.financed, v.apr, v.term, c.pay);
      var yt = '<table class="rp-tbl"><thead><tr><th>Year</th><th>Paid</th><th>Interest</th><th>Toward the car</th><th>Still owed</th></tr></thead><tbody>' +
        (years.length ? years.map(function (r) {
          return '<tr><td>' + r.year + '</td><td>' + money(r.paid) + '</td><td>' + money(r.interest) + '</td><td>' + money(r.principal) + '</td><td>' + money(r.balance) + '</td></tr>';
        }).join("") : '<tr><td colspan="5">Nothing borrowed.</td></tr>') + '</tbody></table>';
      var up = calc(withV(v, { apr: v.apr + 1 }));

      var page1 = '<div class="rp-page">' + rpHead("Safe Pricing report") +
        '<h1 class="rp-h1">Can you afford a ' + money(v.price) + ' car?</h1>' +
        '<p class="rp-sub">' + (st ? st.name : v.state) + ' · ' + downText(v, c) + ' · ' + v.term + '-month loan at ' + rateText(v.apr) + ' APR · taxes and fees ' + (v.roll ? 'rolled into the loan' : 'paid up front') + '</p>' +
        '<div class="rp-kpis">' + kpi("Car payment", money(c.pay), "a month") + kpi("Total cost to own", money(c.total), "a month") +
          kpi("Income needed at 10%", money(c10.needYearly), "a year · " + money(c10.needMonthly) + " a month", "rp-hi") +
          kpi("Interest over the loan", money(c.interest), "on " + money(c.financed) + " borrowed") + '</div>' + note +
        '<div class="rp-cols"><section><h2 class="rp-h2">Your Numbers</h2>' + yours + '</section>' +
        '<section><h2 class="rp-h2">Monthly Cost</h2>' + monthly + '<h2 class="rp-h2">Income You Need</h2>' + kv(incRows) + '</section></div>' +
        '<section class="rp-sec"><h2 class="rp-h2">Interest Over the Life of the Loan</h2><div class="rp-int"><div>' +
          '<span class="stb-k" style="font-size:6.5pt">Total interest</span><b class="rp-big">' + money(c.interest) + '</b>' +
          '<div class="rp-split"><span style="width:' + pp + '%;background:#6B6E73"></span><span style="width:' + (whole > 0 ? 100 - pp : 0) + '%;background:#AD0304"></span></div>' +
          '<div class="rp-split-key"><span><i style="background:#6B6E73"></i>Borrowed ' + money(c.financed) + '</span><span><i style="background:#AD0304"></i>Interest ' + money(c.interest) + '</span></div>' +
          kv([
            ["Total of all payments", money(c.totalPaid)],
            ["Paid back for every $1 borrowed", c.financed > 0 ? cents(c.totalPaid / c.financed) : "$0.00"],
            ["Each extra 1% of APR adds", money(up.interest - c.interest)],
            ["Each extra $1,000 down saves", money(de.saved) + " interest · " + money(de.drop) + "/mo"],
            ["Car's total cost (price, tax, fees, interest)", money(c.allIn)]
          ]) +
        '</div><div>' + yt + '</div></div></section>' +
      '</div>';

      var cmp = '<table class="rp-tbl"><thead><tr><th>Length</th><th>Payment</th><th>Interest</th><th>Income at 10%</th></tr></thead><tbody>' +
        compare(v).map(function (r) {
          return '<tr' + (r.n === v.term ? ' class="is-sel"' : '') + '><td>' + r.n + ' months</td><td>' + money(r.pay) + '</td><td>' + money(r.interest) + '</td><td>' + money(r.need10) + '</td></tr>';
        }).join("") + '</tbody></table>';
      var math = '<ul class="rp-math">' + mathParts(v, c).map(function (m) { return '<li><span>' + m.k + '</span>' + m.html + '</li>'; }).join("") + '</ul>';

      var page2 = '<div class="rp-page">' + rpHead("Safe Pricing report") +
        '<div class="rp-cols"><section><h2 class="rp-h2">Compare Loan Lengths</h2>' + cmp +
          '<p class="rp-intro" style="margin-top:5pt;font-size:7.5pt;color:#6B6E73">Longer loans lower the payment but cost more in interest.</p>' + rpFoot() + '</section>' +
        '<section><h2 class="rp-h2">The Math</h2>' + math + '</section></div>' +
      '</div>';
      return page1 + page2;
    }

    function buildAffordReport(v, a) {
      var st = STATE[v.state], ve = effective(v, a), c = calc(ve), ca = a.ca;
      var longN = v.term < 84 ? 84 : 60;
      var cl = calc(withV(v, { price: a.price, term: longN }));
      var extraInt = longN > v.term ? cl.interest - ca.interest : ca.interest - cl.interest;
      var ck = carCheck(v, a);

      var steps = [
        "Ask for a monthly payment of <b>" + money(a.maxPay) + " or less</b>, with tax and fees included.",
        "Keep the out-the-door price (price, tax and fees) at or under <b>" + money(a.otd) + "</b>. That's a car priced around <b>" + money(a.price) + "</b>.",
        "Look for <b>" + rateText(v.apr) + " APR or lower</b> on a <b>" + v.term + "-month</b> loan. A pre-approval from your bank or credit union gives you a rate to compare with the dealer's.",
        "Bring <b>" + money(ca.down) + "</b> down. On a " + money(a.price) + " car the rule of thumb is <b>" + money(a.price * 0.2) + "</b> (20%) for new and <b>" + money(a.price * 0.1) + "</b> (10%) for used.",
        longN > v.term
          ? "Watch the loan length. On a " + money(a.price) + " car, " + longN + " months costs <b>" + money(extraInt) + " more</b> in interest than " + v.term + ", even though the payment is lower."
          : "Watch the loan length. On a " + money(a.price) + " car, " + v.term + " months costs <b>" + money(extraInt) + " more</b> in interest than 60."
      ];
      if (ck) steps.push("The car you have in mind: " + ck.text + " " + ck.gap);

      var budgetRows = [
        ["Pay a year", money(a.yearly)], ["Pay a month", money(a.monthly)], ["Share for a car", v.pct + "%"],
        ["Car budget", money(a.budget)]
      ];
      if (v.basis !== "payment") budgetRows = budgetRows.concat([["Gas", money(-a.gas)], ["Insurance", money(-v.ins)], ["Maintenance", money(-v.maint)]]);
      budgetRows.push(["Left for the car payment", money(a.maxPay) + " a month", "rp-total rp-red"]);

      var nums = kv([
        ["Down payment", downText(v, ca)],
        ["Fees", money(v.fees)],
        ["State", (st ? st.name : v.state) + ", " + rateText(ca.t.rate) + (ca.t.capped ? " (capped at $500)" : "")],
        ["Local tax", rateText(v.localRate)],
        ["Taxes and fees", v.roll ? "Rolled into the loan" : "Paid up front"],
        ["Interest rate (APR)", rateText(v.apr)],
        ["Loan length", v.term + " months"],
        ["Miles a year", intText(v.miles)],
        ["Fuel economy", (Math.round(v.mpg * 10) / 10) + " mpg"],
        ["Gas price", cents(v.gas) + " a gallon"],
        ["Budget covers", v.basis === "payment" ? "Car payment only" : "Total cost to own"]
      ]);

      var range = '<table class="rp-tbl"><thead><tr><th>Length</th><th>Payment</th><th>Car up to</th><th>Out the door</th><th>Borrowed</th><th>Interest</th></tr></thead><tbody>' +
        termList(v).map(function (n) {
          var x = afford(withV(v, { term: n }));
          return '<tr' + (n === v.term ? ' class="is-sel"' : '') + '><td>' + n + ' months</td><td>' + money(x.maxPay) + '</td><td>' + money(x.ok ? x.price : 0) + '</td><td>' + money(x.ok ? x.otd : 0) + '</td><td>' + money(x.ok ? x.ca.financed : 0) + '</td><td>' + money(x.ok ? x.ca.interest : 0) + '</td></tr>';
        }).join("") + '</tbody></table>';

      var page1 = '<div class="rp-page">' + rpHead("Safe Pricing dealer report") +
        '<h1 class="rp-h1">What can you afford on ' + money(a.yearly) + ' a year?</h1>' +
        '<p class="rp-sub">' + v.pct + '% of income · ' + (st ? st.name : v.state) + ' · ' + downText(v, ca) + ' · ' + v.term + '-month loan at ' + rateText(v.apr) + ' APR</p>' +
        '<div class="rp-kpis">' +
          kpi("Car budget", money(a.budget), "a month · " + v.pct + "% of " + money(a.monthly)) +
          kpi("Ask for a payment of", money(a.maxPay), "a month or less", "rp-hi") +
          kpi("Car price up to", money(a.price), "before tax and fees") +
          kpi("Out-the-door up to", money(a.otd), "with tax and fees") + '</div>' +
        '<div class="rp-deal"><h3>Take This to the Dealer</h3><ol>' + steps.map(function (s) { return '<li>' + s + '</li>'; }).join("") + '</ol></div>' +
        '<div class="rp-cols"><section><h2 class="rp-h2">Your Monthly Car Budget</h2>' + kv(budgetRows) + '</section>' +
        '<section><h2 class="rp-h2">Your Numbers</h2>' + nums + '</section></div>' +
        '<section class="rp-sec"><h2 class="rp-h2">Your Buying Range by Loan Length</h2>' + range +
        '<p class="rp-intro" style="margin-top:5pt;font-size:7.5pt;color:#6B6E73">The same monthly payment buys more car over a longer loan, but the interest grows.</p></section>' + rpFoot() +
      '</div>';

      var list = SHARES.indexOf(v.pct) < 0 ? SHARES.concat([v.pct]).sort(function (x, y) { return x - y; }) : SHARES;
      var shares = '<table class="rp-tbl"><thead><tr><th>Share</th><th>Budget</th><th>Payment</th><th>Car up to</th><th>Out the door</th></tr></thead><tbody>' +
        list.map(function (p) {
          var x = afford(withV(v, { pct: p }));
          return '<tr' + (p === v.pct ? ' class="is-sel"' : '') + '><td>' + p + '%' + (p === 10 ? ' (safe)' : '') + '</td><td>' + money(x.budget) + '</td><td>' + money(x.maxPay) + '</td><td>' + money(x.ok ? x.price : 0) + '</td><td>' + money(x.ok ? x.otd : 0) + '</td></tr>';
        }).join("") + '</tbody></table>';
      var mind = ck ? '<section><h2 class="rp-h2">The Car You Have in Mind</h2>' +
        '<div style="margin:0 0 5pt"><span class="stb-pill stb-pill--' + ck.vd.kind + '" style="height:17pt;padding:0 7pt;font-size:7.5pt">' + ck.vd.label + '</span></div>' +
        kv([["Price", money(v.price)], ["Car payment", money(ck.c.pay) + " a month"], ["Total cost to own", money(ck.c.total) + " a month"],
            ["Share of your income", pctText(ck.vd.share)], ["Versus your budget", (ck.c.counted - a.budget > 0.5 ? money(ck.c.counted - a.budget) + " over" : money(a.budget - ck.c.counted) + " under") + " a month"]]) + '</section>' : '';

      var math = '<ul class="rp-math rp-math--cols">' + affordMath(v, a).concat(mathParts(withV(v, { price: a.price }), ca).filter(function (m) { return m.id === "tax" || m.id === "gas" || m.id === "interest"; }))
        .map(function (m) { return '<li><span>' + m.k + '</span>' + m.html + '</li>'; }).join("") + '</ul>';

      var page2 = '<div class="rp-page">' + rpHead("Safe Pricing dealer report") +
        (mind ? '<div class="rp-cols"><section><h2 class="rp-h2">How Your Share of Income Changes Things</h2>' + shares + '</section>' + mind + '</div>'
              : '<section><h2 class="rp-h2">How Your Share of Income Changes Things</h2>' + shares + '</section>') +
        '<section class="rp-sec"><h2 class="rp-h2">The Math</h2>' + math + '</section>' +
      '</div>';
      return page1 + page2;
    }

    function buildReport() {
      var v = read();
      var a = state.mode === "afford" ? afford(v) : null;
      $("stb-report").innerHTML = a && a.ok ? buildAffordReport(v, a) : buildEarnReport(effective(v, a));
    }


    /* ---------- info buttons: one tooltip at a time ---------- */
    var openPop = null;
    function closePop(refocus) {
      if (!openPop) return;
      openPop.panel.classList.remove("is-open");
      openPop.panel.style.left = openPop.panel.style.top = openPop.panel.style.width = "";
      openPop.btn.setAttribute("aria-expanded", "false");
      if (refocus) openPop.btn.focus();
      openPop = null;
    }
    function placePop() {
      if (!openPop) return;
      var p = openPop.panel, b = openPop.btn;
      if (!b.offsetParent) { closePop(); return; }
      var vw = document.documentElement.clientWidth;
      var w = Math.min(380, vw - 24);
      p.style.width = w + "px";
      var br = b.getBoundingClientRect();
      var parent = p.offsetParent || document.body;
      var pr = parent.getBoundingClientRect();
      var mid = br.left + br.width / 2;
      var left = Math.max(12, Math.min(mid - 28, vw - w - 12));
      p.style.left = (left - pr.left) + "px";
      p.style.top = (br.bottom - pr.top + 10) + "px";
      p.style.setProperty("--arrow", (mid - left) + "px");
    }
    function togglePop(btn) {
      var panel = $(btn.getAttribute("aria-controls"));
      if (!panel) return;
      if (openPop && openPop.btn === btn) { closePop(); return; }
      closePop();
      openPop = { btn: btn, panel: panel };
      panel.classList.add("is-open");
      btn.setAttribute("aria-expanded", "true");
      placePop();
    }
    root.addEventListener("click", function (e) {
      var b = e.target.closest(".stb-info[aria-controls]");
      if (b) { e.preventDefault(); togglePop(b); return; }
      if (openPop && !openPop.panel.contains(e.target)) closePop();
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && openPop) closePop(true); });
    window.addEventListener("resize", function () { if (visible()) placePop(); });

    /* ---------- wiring ---------- */
    var sel = $("state");
    STATES.forEach(function (s) {
      var o = document.createElement("option");
      o.value = s[0]; o.textContent = s[1];
      sel.appendChild(o);
    });

    function applyState(code, keepRate) {
      sel.value = code;
      state.rateEdited = false;
      if (!keepRate) {
        var st = STATE[code];
        var r = st.rule === "ct" ? (num($("price").value) > 50000 ? 7.75 : 6.35) : st.rate;
        setField("stateRate", r);
      }
    }
    function pressSeg(groupId, val) {
      var btns = $(groupId).querySelectorAll("button");
      for (var i = 0; i < btns.length; i++) btns[i].setAttribute("aria-pressed", String(btns[i].getAttribute("data-v") === String(val)));
    }
    function setTerm(n) {
      if (TERMS.indexOf(n) < 0) { setField("termN", n); setTermOwn(true); render(); return; }
      setTermOwn(false);
      state.term = n; pressSeg("term", n); render();
    }
    function setPct(p) {
      if (p !== Math.round(p) || p < 5 || p > 20) { setField("pctN", p); setPctOwn(true); render(); return; }
      setPctOwn(false);
      $("pct").value = p; $("pct2").value = p; render();
    }
    // What you typed, kept between the limits; an empty box falls back to the usual pick
    function ownTerm() {
      var raw = $("termN").value.trim(), x = Math.round(num(raw));
      if (raw === "" || !(x > 0)) return { n: state.term, msg: "Type a number of months" };
      var n = Math.min(OWN.term[1], Math.max(OWN.term[0], x));
      return { n: n, msg: n !== x ? "Loan lengths here run " + OWN.term[0] + " to " + OWN.term[1] + " months, so this uses " + n : "" };
    }
    function ownPct() {
      var raw = $("pctN").value.trim(), x = Math.round(num(raw) * 10) / 10;
      var slider = Math.min(20, Math.max(5, num($("pct").value) || 10));
      if (raw === "" || !(x > 0)) return { n: slider, msg: "Type a percentage" };
      var n = Math.min(OWN.pct[1], Math.max(OWN.pct[0], x));
      return { n: n, msg: n !== x ? "Shares here run " + OWN.pct[0] + "% to " + OWN.pct[1] + "%, so this uses " + n + "%" : "" };
    }
    // Ticking the box swaps the usual buttons (or slider) for a box you type in. When you tick it
    // yourself, the box starts at your current pick and is ready to type over. Callers render.
    function setTermOwn(on, byUser) {
      state.termOwn = !!on;
      $("termOwn").checked = state.termOwn;
      $("term").hidden = state.termOwn;
      $("termN-box").hidden = !state.termOwn;
      if (state.termOwn && byUser) { setField("termN", state.term); $("termN").focus(); $("termN").select(); }
    }
    function setPctOwn(on, byUser) {
      state.pctOwn = !!on;
      $("pctOwn").checked = state.pctOwn;
      $("pct").hidden = state.pctOwn;
      $("pct-ticks").hidden = state.pctOwn;
      $("pctN-box").hidden = !state.pctOwn;
      if (state.pctOwn && byUser) { setField("pctN", Math.min(20, Math.max(5, num($("pct").value) || 10))); $("pctN").focus(); $("pctN").select(); }
    }

    // Mode tabs
    function setMode(mode, focus) {
      state.mode = mode === "afford" && AFFORD_ON ? "afford" : "earn";
      root.setAttribute("data-mode", state.mode);
      ["earn", "afford"].forEach(function (m) {
        var t = $("tab-" + m), on = m === state.mode;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        if (on && focus) t.focus();
      });
      render();
    }
    $$(".stb-tabs button").forEach(function (b) {
      b.addEventListener("click", function () { setMode(b.getAttribute("data-mode")); });
      b.addEventListener("keydown", function (e) {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); setMode(state.mode === "earn" ? "afford" : "earn", true); }
      });
    });

    // Down payment in $ or %
    function setDownMode(mode, convert) {
      var v = read(), a = state.mode === "afford" ? afford(v) : null, ve = effective(v, a), c = calc(ve);
      if (convert && mode !== state.downMode) {
        if (mode === "pct") setField("down", ve.price > 0 ? Math.round(c.down / ve.price * 1000) / 10 : 20);
        else setField("down", Math.round(c.down) || 5000);
      }
      state.downMode = mode;
      $("down").setAttribute("data-fmt", mode === "pct" ? "rate" : "money");
      fmtField($("down"));
      $("down-pre").hidden = mode === "pct";
      $("down-suf").hidden = mode !== "pct";
      pressSeg("downMode", mode);
    }
    $("downMode").addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      setDownMode(b.getAttribute("data-v"), true); render();
    });

    // Pay: one yearly value behind the scenes, shown per year, month or hour
    function syncIncomeFromR() {
      var raw = $("rinc").value.trim();
      setField("income", raw === "" ? "" : r2(num(raw) * UNIT[state.incUnit]));
    }
    function syncRFromIncome() {
      var raw = $("income").value.trim();
      setField("rinc", raw === "" ? "" : r2(num(raw) / UNIT[state.incUnit]));
    }
    function setIncUnit(u) {
      state.incUnit = UNIT[u] ? u : "year";
      pressSeg("incUnit", state.incUnit);
      $("rinc-suf").textContent = UNIT_TEXT[state.incUnit];
      $("rinc").placeholder = state.incUnit === "hour" ? "36.00" : state.incUnit === "month" ? "6,250" : "75,000";
      syncRFromIncome();
    }
    // Running costs: Monthly or Yearly. Behind the scenes miles stay a year and insurance and maintenance
    // stay a month, so the math, links and report don't change; only the boxes switch.
    var RUN_YEARLY = { miles: true, ins: false, maint: false };   // true: the stored value is already yearly
    function runShown(k, n) { return state.runUnit === "year" ? (RUN_YEARLY[k] ? n : n * 12) : (RUN_YEARLY[k] ? n / 12 : n); }
    function runStored(k, n) { return state.runUnit === "year" ? (RUN_YEARLY[k] ? n : n / 12) : (RUN_YEARLY[k] ? n * 12 : n); }
    function showRun() {
      ["miles", "ins", "maint"].forEach(function (k) {
        var el = $(k), n = state.run[k];
        setField(k, n === "" || n == null ? "" : (k === "miles" ? Math.round(runShown(k, n)) : r2(runShown(k, n))));
        el._shown = el.value;
      });
    }
    function runRead(k) {
      // Use the stored value until the box is edited, so switching back and forth never drifts
      var el = $(k);
      if (el.value !== el._shown) { state.run[k] = runStored(k, Math.max(0, num(el.value))); el._shown = el.value; }
      return Math.max(0, +state.run[k] || 0);
    }
    function setRunUnit(u) {
      ["miles", "ins", "maint"].forEach(runRead);   // keep anything just typed
      state.runUnit = u === "year" ? "year" : "month";
      pressSeg("runUnit", state.runUnit);
      ["miles", "ins", "maint"].forEach(function (k) { $(k + "-suf").textContent = state.runUnit === "year" ? "a year" : "a month"; });
      showRun();
    }
    $("runUnit").addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      setRunUnit(b.getAttribute("data-v")); render();
    });

    $("rinc").addEventListener("input", syncIncomeFromR);
    $("income").addEventListener("input", syncRFromIncome);
    $("incUnit").addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      setIncUnit(b.getAttribute("data-v")); render();
    });

    var inputs = root.querySelectorAll("input[data-fmt]");
    for (var i = 0; i < inputs.length; i++) {
      inputs[i].addEventListener("input", render);
      inputs[i].addEventListener("blur", function () { fmtField(this); render(); });
      inputs[i].addEventListener("focus", function () { var el = this; setTimeout(function () { try { el.select(); } catch (e) {} }, 0); });
    }
    $("stateRate").addEventListener("input", function () { state.rateEdited = true; });
    sel.addEventListener("change", function () { applyState(sel.value); render(); });
    $("roll").addEventListener("change", render);
    $$(".js-range").forEach(function (el) { el.addEventListener("input", function () { setPct(num(el.value)); }); });

    $("termOwn").addEventListener("change", function () { setTermOwn(this.checked, true); render(); });
    $("pctOwn").addEventListener("change", function () { setPctOwn(this.checked, true); render(); });
    $("term").addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      setTerm(parseInt(b.getAttribute("data-v"), 10));
    });
    $$(".js-basis").forEach(function (g) {
      g.addEventListener("click", function (e) {
        var b = e.target.closest("button"); if (!b) return;
        state.basis = b.getAttribute("data-v"); render();
      });
    });

    // Clickable table rows: loan length or share
    function onRow(e) {
      if (e.type === "keydown" && e.key !== "Enter" && e.key !== " ") return;
      var tr = e.target.closest("tr[data-n], tr[data-pct]"); if (!tr) return;
      if (e.type === "keydown") e.preventDefault();
      var table = tr.closest("table").id;
      if (tr.hasAttribute("data-pct")) setPct(num(tr.getAttribute("data-pct")));
      else setTerm(parseInt(tr.getAttribute("data-n"), 10));
      if (e.type === "keydown") { var again = $(table).querySelector("tr.is-sel"); if (again) again.focus(); }
    }
    ["i-compare", "a-terms", "a-shares"].forEach(function (id) {
      $(id).addEventListener("click", onRow);
      $(id).addEventListener("keydown", onRow);
    });


    // show the math
    function setMath(on) {
      if (on && openPop && openPop.panel.classList.contains("stb-math")) closePop();
      $("showMath").checked = on;
      root.classList.toggle("show-math", on);
    }
    $("showMath").addEventListener("change", function () { setMath(this.checked); });
    document.addEventListener("keydown", function (e) {
      var tag = (document.activeElement && document.activeElement.tagName) || "";
      if (!visible()) return;
      if ((e.key === "m" || e.key === "M") && !e.metaKey && !e.ctrlKey && !e.altKey && !/INPUT|SELECT|TEXTAREA/.test(tag) && !(document.activeElement && document.activeElement.isContentEditable)) setMath(!$("showMath").checked);
    });

    // report
    // Printing only swaps the page for the report while this tool is the page on screen
    var html = document.documentElement;
    $("print").addEventListener("click", function () { buildReport(); html.classList.add("stb-printing"); window.print(); });
    window.addEventListener("beforeprint", function () { if (visible()) { buildReport(); html.classList.add("stb-printing"); } });
    window.addEventListener("afterprint", function () { html.classList.remove("stb-printing"); });

    /* ---------- shareable links ---------- */
    var KEYS = { price: "p", down: "d", downMode: "dm", fees: "f", state: "st", stateRate: "sr", localRate: "lr", roll: "roll", apr: "apr",
                 term: "n", miles: "mi", mpg: "mpg", gas: "gas", ins: "ins", maint: "mnt", pct: "pct", basis: "b", income: "inc", incUnit: "iu", runUnit: "ru" };

    function load(values, fromUrl) {
      applyState(STATE[values.state] ? values.state : DEFAULTS.state, true);
      ["price","fees","stateRate","localRate","apr","mpg","gas","income"].forEach(function (k) { setField(k, values[k]); });
      state.run = { miles: num(values.miles), ins: num(values.ins), maint: num(values.maint) };
      ["miles", "ins", "maint"].forEach(function (k) { $(k)._shown = $(k).value; });
      setRunUnit(values.runUnit);
      setField("down", values.down);
      setDownMode(values.downMode === "pct" ? "pct" : "usd", false);
      setIncUnit(values.incUnit);
      $("roll").checked = !!values.roll;
      var pv = +values.pct, tv = Math.round(+values.term);
      var pctOwn = pv > 0 && (pv !== Math.round(pv) || pv < 5 || pv > 20);
      $("pct").value = pctOwn || !(pv > 0) ? DEFAULTS.pct : pv; $("pct2").value = $("pct").value;
      if (pctOwn) setField("pctN", Math.min(OWN.pct[1], Math.max(OWN.pct[0], Math.round(pv * 10) / 10)));
      setPctOwn(pctOwn);
      var termOwn = tv > 0 && TERMS.indexOf(tv) < 0;
      state.term = TERMS.indexOf(tv) >= 0 ? tv : DEFAULTS.term;
      if (termOwn) setField("termN", Math.min(OWN.term[1], Math.max(OWN.term[0], tv)));
      setTermOwn(termOwn);
      state.basis = values.basis === "payment" ? "payment" : "total";
      var st = STATE[values.state];
      var expected = st ? (st.rule === "ct" ? (+values.price > 50000 ? 7.75 : 6.35) : st.rate) : +values.stateRate;
      state.rateEdited = !!fromUrl && +values.stateRate !== expected;
      pressSeg("term", state.term);
      render();
    }

    function fromQuery() {
      var q = new URLSearchParams(location.search), out = {}, any = false;
      Object.keys(DEFAULTS).forEach(function (k) {
        var key = KEYS[k];
        if (q.has(key)) {
          any = true;
          var raw = q.get(key);
          if (k === "state") out[k] = raw.toUpperCase();
          else if (k === "basis" || k === "downMode" || k === "incUnit") out[k] = raw;
          else if (k === "runUnit") out[k] = raw === "y" || raw === "year" ? "year" : "month";
          else if (k === "roll") out[k] = raw !== "0";
          else if (k === "price" && raw === "") out[k] = "";
          else out[k] = num(raw);
        } else out[k] = DEFAULTS[k];
      });
      if (out.income === 0) out.income = "";
      // links made with Yearly picked carry yearly insurance and maintenance
      if (out.runUnit === "year") { if (q.has("ins")) out.ins = out.ins / 12; if (q.has("mnt")) out.maint = out.maint / 12; }
      if (any && !q.has("sr")) out.stateRate = STATE[out.state] ? STATE[out.state].rate : DEFAULTS.stateRate;
      if (q.get("video") === "1") root.classList.add("is-video");
      if (q.get("m") === "afford" && AFFORD_ON) { state.mode = "afford"; root.setAttribute("data-mode", "afford"); }
      setMath(q.get("math") === "1" && q.get("video") !== "1");
      return any ? out : null;
    }

    function shareUrl() {
      var v = read(), q = new URLSearchParams();
      if (state.mode === "afford") q.set("m", "afford");
      q.set("p", v.price > 0 ? v.price : ""); q.set("d", v.downMode === "pct" ? v.downPct : v.down); if (v.downMode === "pct") q.set("dm", "pct");
      q.set("f", v.fees); q.set("st", v.state); q.set("sr", v.stateRate);
      q.set("lr", v.localRate); q.set("roll", v.roll ? 1 : 0); q.set("apr", v.apr); q.set("n", v.term);
      var yl = state.runUnit === "year";
      q.set("mi", Math.round(v.miles)); q.set("mpg", v.mpg); q.set("gas", v.gas);
      q.set("ins", r2(yl ? v.ins * 12 : v.ins)); q.set("mnt", r2(yl ? v.maint * 12 : v.maint)); if (yl) q.set("ru", "y");
      q.set("pct", v.pct); q.set("b", v.basis);
      if (state.mode === "afford" && v.income > 0) { q.set("inc", v.income); if (state.incUnit !== "year") q.set("iu", state.incUnit); }
      return location.href.split(/[?#]/)[0] + "?" + q.toString() + location.hash;
    }

    /* Budget around this car: hands this car's monthly costs to the Paycheck Planner (js/paycheck.js), then the link opens it */
    var budgetLink = $("budget");
    if (budgetLink) {
      budgetLink.setAttribute("href", window.RS_LIVE ? "/tools/paycheck-planner" : "#tools-paycheck-planner");
      budgetLink.addEventListener("click", function () {
        var v = read(), c = calc(v);
        var h = { price: v.price, pay: c.pay, gas: c.gas, ins: v.ins, maint: v.maint };
        if (state.mode === "afford" && v.income > 0) { h.income = v.income; h.incUnit = state.incUnit; }
        if (window.RSPay) window.RSPay.handoff(h); else { try { sessionStorage.setItem("rs-pp-car", JSON.stringify(h)); } catch (e) {} }
      });
    }
    $("copy").addEventListener("click", function () {
      var url = shareUrl(), btn = this, label = btn.textContent;
      function done(ok) { btn.textContent = ok ? "Link copied" : "Copy failed"; setTimeout(function () { btn.textContent = label; }, 1800); }
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(url).then(function () { done(true); }, function () { done(false); });
      else {
        var t = document.createElement("textarea"); t.value = url; t.style.position = "fixed"; t.style.opacity = "0";
        document.body.appendChild(t); t.select();
        var ok = false; try { ok = document.execCommand("copy"); } catch (e) {}
        document.body.removeChild(t); done(ok);
      }
    });

    function resetAll() {
      var q = new URLSearchParams(location.search), keep = new URLSearchParams();
      ["video", "embed", "math"].forEach(function (k) { if (q.has(k)) keep.set(k, q.get(k)); });
      if (state.mode === "afford") keep.set("m", "afford");
      if (history.replaceState) history.replaceState(history.state, "", location.href.split(/[?#]/)[0] + (keep.toString() ? "?" + keep.toString() : "") + location.hash);
      load(DEFAULTS, false);
    }
    $("reset").addEventListener("click", resetAll);
    $("reset2").addEventListener("click", resetAll);

    /* ---------- one-column layout (phones, tablets, narrow windows): the toolbar buttons sit at the bottom, stacked; Reset stays at the top too ---------- */
    (function placeActions() {
      var acts = root.querySelector(".stb-toolbar-actions"), bar = root.querySelector(".stb-toolbar"), slot = $("end-slot");
      if (!acts || !bar || !slot || !window.matchMedia) return;
      var mq = window.matchMedia("(max-width: 1000px)");
      function place() {
        if (mq.matches) { if (acts.parentNode !== slot) slot.appendChild(acts); }
        else if (acts.parentNode !== bar) bar.appendChild(acts);
      }
      // "Save to my profile" is added by js/profile.js once you're signed in; it leads the group
      function saveFirst() { var sv = acts.querySelector(".rsp-save"); if (sv && sv !== acts.firstElementChild) acts.insertBefore(sv, acts.firstElementChild); }
      if (window.MutationObserver) new MutationObserver(saveFirst).observe(acts, { childList: true });
      place(); saveFirst();
      if (mq.addEventListener) mq.addEventListener("change", place); else if (mq.addListener) mq.addListener(place);
    })();

    /* ---------- mobile summary bar ---------- */
    var bar = $("stb-bar");
    function resultsEl() { return state.mode === "afford" ? $("stb-afford") : $("stb-results"); }
    bar.addEventListener("click", function () { resultsEl().scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }); });
    function updateBar() {
      var r = resultsEl().getBoundingClientRect();
      bar.classList.toggle("is-on", visible() && window.scrollY > 120 && r.top > window.innerHeight - 40);
    }
    window.addEventListener("scroll", updateBar, { passive: true });
    window.addEventListener("resize", updateBar);

    // expose the math for testing / reuse
    var api = { shareUrl: shareUrl, calc: calc, afford: afford, maxPrice: maxPrice, amortize: amortize, compare: compare, read: read, buildReport: buildReport, setMode: setMode, states: STATE, root: root };

    var initial = fromQuery();
    load(initial || DEFAULTS, true);
    setMode(state.mode);
    return api;
  }

  window.RSSafePricing = { mount: mount, version: "1.0", get instance() { return instance; } };

  function auto() {
    var el = document.querySelector("[data-rs-safe-pricing]");
    if (el) mount(el, { standalone: el.getAttribute("data-rs-safe-pricing") === "standalone" });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", auto); else auto();
})();