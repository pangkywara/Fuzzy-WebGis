"use client";

import { useEffect, useRef } from "react";
import { useMap } from "react-leaflet";

interface GeomanControlsProps {
  onCreated: (e: any) => void;
  isDragMode: boolean;
}

export default function GeomanControls({
  onCreated,
  isDragMode,
}: GeomanControlsProps) {
  const map = useMap();
  const customControlAdded = useRef(false);

  useEffect(() => {
    const pm = (map as any).pm;
    if (pm) {
      if (isDragMode) pm.enableGlobalDragMode();
      else pm.disableGlobalDragMode();
    }
  }, [isDragMode, map]);

  useEffect(() => {
    const pm = (map as any).pm;

    const handleKeyDown = (e: KeyboardEvent) => {
      try {
        if ((e.ctrlKey || e.metaKey) && e.key === "z" && !e.shiftKey) {
          if (pm?.Draw?.Line?.enabled()) {
            e.preventDefault();
            pm.Draw.Line?._removeLastVertex?.();
          } else if (pm?.Draw?.Polygon?.enabled()) {
            e.preventDefault();
            pm.Draw.Polygon?._removeLastVertex?.();
          }
        }
      } catch (err) {
        console.error("Undo err", err);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    if (pm) {
      pm.setGlobalOptions({ continueDrawing: false });
      pm.addControls({
        drawMarker: false,
        drawCircleMarker: false,
        drawRectangle: false,
        drawCircle: false,
        drawPolyline: true,
        drawPolygon: true,
        drawText: false,
        editMode: true,
        dragMode: false,
        cutPolygon: false,
        removalMode: true,
      });

      if (!customControlAdded.current) {
        customControlAdded.current = true;
        try {
          if (pm.Toolbar?.createCustomControl) {
            pm.Toolbar.createCustomControl({
              name: "Undo",
              block: "draw",
              title: "Undo last point (Ctrl+Z)",
              className: "leaflet-pm-icon-undo",
              onClick: () => {
                try {
                  if (pm.Draw?.Line?.enabled()) {
                    pm.Draw.Line?._removeLastVertex?.();
                  } else if (pm.Draw?.Polygon?.enabled()) {
                    pm.Draw.Polygon?._removeLastVertex?.();
                  }
                } catch (e) {
                  console.error(e);
                }
              },
            });
          }
        } catch (e) {
          console.error("Geoman Custom control error", e);
        }
      }
    }

    map.on("pm:create", onCreated);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      map.off("pm:create", onCreated);
      if (pm) pm.removeControls();
    };
  }, [map, onCreated]);

  return null;
}
