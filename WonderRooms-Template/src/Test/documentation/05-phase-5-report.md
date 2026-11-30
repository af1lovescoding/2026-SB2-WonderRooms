# Phase 5 — Cervin 6×6 km DEM

The raw TIFF is ignored by Git. The converter reads block-aligned row windows, averages valid elevations and fills empty blocks with the lowest valid source elevation. It writes an EPSG:2056 pixel-is-area Float32 GeoTIFF and compares every output value with the converter's raster.

```text
3000×3000 | 2 m | origin E 2615000 / N 1095000 | min/max 2113.970–4477.075 m | filled blocks 1250000
```

The sandbox defaults to Cervin at data resolution 1000 and offers the original swissALTI3D tile. Each tile has a static URL. The camera reframes when the displayed tile changes, and export names use the tile and resolution of the displayed DEM.

## Verification

- `DemHeightSource` read Cervin at full resolution with the expected origin, spacing and dimensions. All cells were positive. The complete NE and SW missing-data rectangles matched the minimum. The mesh put the flat NE corner at +X/−Z and the flat SW corner at −X/+Z.
- The highest raster cell was centred at E 2617047 / N 1091673, or x = −953 m and z = +327 m relative to the tile centre. The highest vertex of the 1024-segment mesh was at x = −1031 m, z = +305 m. The mesh samples a coarser grid than the raster.
- The sandbox loaded both tiles on the existing Vite server. Cervin at the default resolution occupied about 90% of the browser viewport width, including the grid. Switching tile, source and resolution disposed all five replaced terrain geometries observed in the browser test. A superseded DEM load left the displayed procedural terrain intact.
- Browser tests confirmed the export name during a pending load and after a simulated failure. A real export at the default resolution produced a binary glTF header and the filename `mountain-cervin-1000.glb`.
- The converter rejected a non-integer block size and a block size that did not divide the source dimensions. The production build passed with the chunk-size warning. Its temporary output directory was inside `src/Test/`.
- No changes were needed in `DemHeightSource.js`, `Mountain.js` or `HeightField.js`. Git confirmed the raw TIFF is ignored and absent from the index. Phase 5 changes are unstaged.
