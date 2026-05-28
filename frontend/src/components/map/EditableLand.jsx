import React, { useRef, useState, useEffect } from 'react';
import { Polygon, Popup } from 'react-leaflet';
import * as turf from '@turf/turf';
import { API_BASE, getLandColor } from '../../config/constants';
import {
  Dialog, DialogContent, DialogHeader, DialogFooter, DialogTitle, DialogDescription
} from '../ui/dialog';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Separator } from '../ui/separator';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';

function EditableLand({ land, onUpdate, onDelete, toast, onHighlight }) {
  const layerRef = useRef(null);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({ name: land.name, status: land.status });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Compute safe coordinate ring — guard against malformed/null backend data
  const ringCoords = Array.isArray(land.coordinates?.[0]) ? land.coordinates[0] : [];

  useEffect(() => {
    // Skip geometry listener if coordinates are malformed
    if (!ringCoords.length || !layerRef.current) return;
    const layer = layerRef.current;

    const handleGeometryChange = async () => {
      const geojson = layer.toGeoJSON();
      const area = turf.area(geojson);
      const coords = geojson.geometry.coordinates;

      try {
        const res = await fetch(`${API_BASE}/api/update_land.php`, {
          method: 'PUT', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: land.id, coordinates: coords, area })
        });
        if (res.ok) onUpdate(land.id, { coordinates: coords, area });
        else toast?.error('Failed to save land geometry');
      } catch (err) {
        console.error('Save geom fail', err);
        toast?.error('Network error saving land geometry');
      }
    };

    layer.on('pm:update', handleGeometryChange);
    layer.on('pm:dragend', handleGeometryChange);
    return () => {
      layer.off('pm:update', handleGeometryChange);
      layer.off('pm:dragend', handleGeometryChange);
    };
  }, [land.id, onUpdate, toast, ringCoords.length]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;

    const trimmedName = formData.name.trim();
    if (!trimmedName) {
      toast?.error('Land parcel name is required');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/api/update_land.php`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: land.id, name: trimmedName, status: formData.status })
      });
      if (res.ok) {
        onUpdate(land.id, { name: trimmedName, status: formData.status });
        setEditing(false);
        toast?.success('Land parcel saved');
      } else {
        toast?.error('Failed to save land parcel');
      }
    } catch (err) {
      console.error(err);
      toast?.error('Network error — land parcel not saved');
    } finally { setSaving(false); }
  };

  const confirmDelete = async () => {
    setShowDeleteConfirm(false);
    setDeleting(true);
    try {
      const res = await fetch(`${API_BASE}/api/delete_land.php`, {
        method: 'DELETE', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: land.id })
      });
      if (res.ok) {
        onDelete(land.id);
        toast?.success('Land parcel deleted');
      } else {
        toast?.error('Failed to delete land parcel');
      }
    } catch (err) {
      console.error(err);
      toast?.error('Network error — land parcel not deleted');
    } finally { setDeleting(false); }
  };

  // Don't render if coordinates are malformed — prevents TypeError crashing the map
  if (!ringCoords.length) return null;

  return (
    <>
      <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete "{land.name}"?</DialogTitle>
            <DialogDescription>
              This will permanently remove the land parcel. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteConfirm(false)}>Cancel</Button>
            <Button variant="destructive" onClick={confirmDelete}>Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Polygon
        ref={layerRef}
        positions={ringCoords.map(c => [c[1], c[0]])}
        color={getLandColor(land.status)}
        eventHandlers={{ popupopen: () => onHighlight?.(land.id) }}
      >
        <Popup>
          {!editing ? (
            <Card className="min-w-[200px] shadow-none border-0 p-0">
              <CardHeader className="pb-2 pt-3 px-3">
                <CardTitle className="text-sm">{land.name}</CardTitle>
                <Badge style={{ background: getLandColor(land.status), color: 'white', border: 'none', width: 'fit-content', fontSize: '0.7rem' }}>
                  {land.status}
                </Badge>
              </CardHeader>
              <CardContent className="px-3 pb-3">
                <p className="text-xs text-muted-foreground mb-2">Area: {(land.area || 0).toFixed(2)} m²</p>
                <Separator className="mb-2" />
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => setEditing(true)}>Edit</Button>
                  <Button size="sm" variant="destructive" onClick={() => setShowDeleteConfirm(true)} disabled={deleting}>
                    {deleting ? '...' : 'Delete'}
                  </Button>
                </div>
                <p className="text-[10px] text-muted-foreground mt-2">Use map toolbar to drag/edit points</p>
              </CardContent>
            </Card>
          ) : (
            <form onSubmit={handleSave} style={{ minWidth: 200 }}>
              <div><label htmlFor={`land-name-${land.id}`}>Name</label><input id={`land-name-${land.id}`} value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} style={{ width: '100%', marginBottom: 5 }} /></div>
              <div><label htmlFor={`land-status-${land.id}`}>Status</label>
                <select id={`land-status-${land.id}`} value={formData.status} onChange={e => setFormData({ ...formData, status: e.target.value })} style={{ width: '100%', marginBottom: 10 }}>
                  <option value="SHM">SHM</option>
                  <option value="HGB">HGB</option>
                  <option value="HGU">HGU</option>
                  <option value="HP">HP</option>
                </select>
              </div>
              <div className="flex gap-2">
                <Button type="button" size="sm" variant="outline" onClick={() => setEditing(false)}>Cancel</Button>
                <Button type="submit" size="sm" disabled={saving}>{saving ? 'Saving...' : 'Save'}</Button>
              </div>
            </form>
          )}
        </Popup>
      </Polygon>
    </>
  );
}

export default EditableLand;
