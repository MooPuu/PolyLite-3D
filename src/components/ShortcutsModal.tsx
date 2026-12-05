import React from 'react';
import { CloseIcon as X, KeyboardIcon as Keyboard } from './Icons';

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUT_GROUPS = [
  {
    title: 'General & Object Mode',
    items: [
      ['Tab', 'Toggle Object Mode / Edit Mode'],
      ['T / N', 'Collapse / Expand Left & Right Panels'],
      ['Ctrl + Z / Ctrl + Y', 'Undo / Redo'],
      ['Shift + D', 'Duplicate Selected Object (or Faces in Edit)'],
      ['Ctrl + J', 'Join All Visible Objects into Active'],
      ['H / Alt + H', 'Hide Selected / Unhide All Objects'],
      ['Delete / X', 'Delete Selected Object or Geometry'],
      ['?', 'Toggle Shortcuts Help'],
    ],
  },
  {
    title: 'Transforms & Camera',
    items: [
      ['G / W', 'Move (Translate) Gizmo'],
      ['R', 'Rotate Gizmo'],
      ['S', 'Scale Gizmo'],
      ['F', 'Focus / Frame Selected Object'],
      ['Numpad 1 / 3 / 7', 'Front / Right / Top Camera Views'],
    ],
  },
  {
    title: 'Edit Mode (Sub-Object)',
    items: [
      ['1 / 2 / 3', 'Vertex / Edge / Face Selection Mode'],
      ['Shift + Click', 'Add / Toggle Multi-Selection'],
      ['A / Esc / Ctrl + I', 'Select All / Deselect / Invert Selection'],
      ['L', 'Select Linked Mesh Island'],
      ['E / I / B', 'Extrude / Inset / Bevel'],
      ['Ctrl + T', 'Triangulate Faces'],
      ['Shift + F', 'Fill / Make Face from Verts or Edges'],
      ['P', 'Separate Selected Faces to New Object'],
      ['Shift + N', 'Recalculate Normals Outside'],
    ],
  },
];

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            <Keyboard size={16} /> Keyboard Shortcuts
          </div>
          <button className="icon-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>
        <div className="modal-body">
          {SHORTCUT_GROUPS.map((group) => (
            <div key={group.title} className="shortcut-group">
              <h4>{group.title}</h4>
              {group.items.map(([key, desc]) => (
                <div key={key} className="shortcut-row">
                  <kbd>{key}</kbd>
                  <span>{desc}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
