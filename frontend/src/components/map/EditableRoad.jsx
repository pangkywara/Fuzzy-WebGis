import React, { useRef, useState, useEffect } from 'react';
import { Polyline, Popup } from 'react-leaflet';
import * as turf from '@turf/turf';
import { API_BASE, getRoadColor } from '../../config/constants';
import {
  Dialog, DialogContent, DialogHeader, DialogFooter, DialogTitle, DialogDescription
} from '../ui/dialog';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Separator } from '../ui/separator';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';

function EditableRoad({ road, onUpdate, onDelete, toast, onHighlight }) {
  const layerRef = useRef(null);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({ name: road.name, status: road.status });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    if (!layerRef.current) return;
    const layer = layerRef.current;

    const handleGeometryChange = async () => {
      const geojson = layer.toGeoJSON();
      const length = turf.length(geojson, { units: 'meters' });
      const coords = geojson.geometry.coordinates;

      try {
        const res = await fetch(`${API_BASE}/api/update_road.php`, {
          method: 'PUT', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: road.id, coordinates: coords, length })
        });
        if (res.ok) onUpdate(road.id, { coordinates: coords, length });
        else toast?.error('Failed to save road geometry');
      } catch (err) {
        console.error('Save geom fail', err);
        toast?.error('Network error saving road geometry');
      }
    };

    layer.on('pm:update', handleGeometryChange);
    layer.on('pm:dragend', handleGeometryChange);
    return () => {
      layer.off('pm:update', handleGeometryChange);
      layer.off('pm:dragend', handleGeometryChange);
    };
  }, [road.id, onUpdate, toast]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;

    const trimmedName = formData.name.trim();
    if (!trimmedName) {
      toast?.error('Road name is required');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/api/update_road.php`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: road.id, name: trimmedName, status: formData.status })
      });
      if (res.ok) {
        onUpdate(road.id, { name: trimmedName, status: formData.status });
        setEditing(false);
        toast?.success('Road saved');
      } else {
        toast?.error('Failed to save road');
      }
    } catch (err) {
      console.error(err);
      toast?.error('Network error — road not saved');
    } finally { setSaving(false); }
  };

  const confirmDelete = async () => {
    setShowDeleteConfirm(false);
    setDeleting(true);
    try {
      const res = await fetch(`${API_BASE}/api/delete_road.php`, {
        method: 'DELETE', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: road.id })
      });
      if (res.ok) {
        onDelete(road.id);
        toast?.success('Road deleted');
      } else {
        toast?.error('Failed to delete road');
      }
    } catch (err) {
      console.error(err);
      toast?.error('Network error — road not deleted');
    } finally { setDeleting(false); }
  };

  return (
    <>
      <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete "{road.name}"?</DialogTitle>
            <DialogDescription>
              This will permanently remove the road. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteConfirm(false)}>Cancel</Button>
            <Button variant="destructive" onClick={confirmDelete}>Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Polyline
        ref={layerRef}
        positions={road.coordinates.map(c => [c[1], c[0]])}
        color={getRoadColor(road.status)}
        weight={5}
        eventHandlers={{ popupopen: () => onHighlight?.(road.id) }}
      >
        <Popup>
          {!editing ? (
            <Card className="min-w-[200px] shadow-none border-0 p-0">
              <CardHeader className="pb-2 pt-3 px-3">
                <CardTitle className="text-sm">{road.name}</CardTitle>
                <Badge style={{ background: getRoadColor(road.status), color: 'white', border: 'none', width: 'fit-content', fontSize: '0.7rem' }}>
                  {road.status}
                </Badge>
              </CardHeader>
              <CardContent className="px-3 pb-3">
                <p className="text-xs text-muted-foreground mb-2">Length: {(road.length || 0).toFixed(2)} m</p>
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
              <div><label htmlFor={`road-name-${road.id}`}>Name</label><input id={`road-name-${road.id}`} value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} style={{ width: '100%', marginBottom: 5 }} /></div>
              <div><label htmlFor={`road-status-${road.id}`}>Status</label>
                <select id={`road-status-${road.id}`} value={formData.status} onChange={e => setFormData({ ...formData, status: e.target.value })} style={{ width: '100%', marginBottom: 10 }}>
                  <option value="National Road">National Road</option>
                  <option value="Provincial Road">Provincial Road</option>
                  <option value="Regency Road">Regency Road</option>
                </select>
              </div>
              <div className="flex gap-2">
                <Button type="button" size="sm" variant="outline" onClick={() => setEditing(false)}>Cancel</Button>
                <Button type="submit" size="sm" disabled={saving}>{saving ? 'Saving...' : 'Save'}</Button>
              </div>
            </form>
          )}
        </Popup>
      </Polyline>
    </>
  );
}

export default EditableRoad;
