import React, { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';

function GeomanControls({ onCreated, isDragMode }) {
  const map = useMap();
  const customControlAdded = useRef(false);

  useEffect(() => {
    if (map.pm) {
      if (isDragMode) map.pm.enableGlobalDragMode();
      else map.pm.disableGlobalDragMode();
    }
  }, [isDragMode, map]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      try {
        if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
          if (map.pm?.Draw?.Line?.enabled()) {
            e.preventDefault();
            map.pm.Draw.Line?._removeLastVertex?.();
          } else if (map.pm?.Draw?.Polygon?.enabled()) {
            e.preventDefault();
            map.pm.Draw.Polygon?._removeLastVertex?.();
          }
        }
      } catch (err) { console.error('Undo err', err); }
    };

    window.addEventListener('keydown', handleKeyDown);

    if (map.pm) {
      map.pm.setGlobalOptions({ continueDrawing: false });
      map.pm.addControls({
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
          if (map.pm.Toolbar?.createCustomControl) {
            map.pm.Toolbar.createCustomControl({
              name: 'Undo',
              block: 'draw',
              title: 'Undo last point (Ctrl+Z)',
              className: 'leaflet-pm-icon-undo',
              onClick: () => {
                try {
                  if (map.pm.Draw?.Line?.enabled()) {
                    map.pm.Draw.Line?._removeLastVertex?.();
                  } else if (map.pm.Draw?.Polygon?.enabled()) {
                    map.pm.Draw.Polygon?._removeLastVertex?.();
                  }
                } catch (e) { console.error(e); }
              },
            });
          }
        } catch (e) {
          console.error('Geoman Custom control error', e);
        }
      }
    }

    map.on('pm:create', onCreated);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      map.off('pm:create', onCreated);
      if (map.pm) map.pm.removeControls();
    };
  }, [map, onCreated]);

  return null;
}

export default GeomanControls;
