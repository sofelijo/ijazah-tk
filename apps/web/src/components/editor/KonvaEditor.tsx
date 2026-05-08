'use client';

import React, { useRef, useEffect, useState } from 'react';
import { Stage, Layer, Image as KonvaImage, Text, Rect, Transformer, Group, Line } from 'react-konva';

interface FieldConfig {
  id: string;
  type?: string;
  variable: string;
  label: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
  imageUrl?: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: string;
  fontColor: string;
  textAlign: string;
  maxWidth: number;
  rotation: number;
}

interface TemplateVariable {
  variable: string;
  label: string;
  sample: string;
}

interface KonvaEditorProps {
  fields: any[];
  backgroundUrl: string | null;
  selectedField: string | null;
  onSelect: (id: string | null) => void;
  onFieldMove: (id: string, x: number, y: number) => void;
  onFieldUpdate: (id: string, updates: Partial<FieldConfig>) => void;
  templateVariables: TemplateVariable[];
  orientation?: 'landscape' | 'portrait';
}

function ImageField({
  field,
  isSelected,
  selectedRef,
  onSelect,
  onFieldUpdate,
}: {
  field: FieldConfig;
  isSelected: boolean;
  selectedRef: React.MutableRefObject<any>;
  onSelect: (id: string | null) => void;
  onFieldUpdate: (id: string, updates: Partial<FieldConfig>) => void;
}) {
  const [image, setImage] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    if (!field.imageUrl) {
      setImage(null);
      return;
    }

    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.src = field.imageUrl;
    img.onload = () => setImage(img);
  }, [field.imageUrl]);

  if (!image) return null;

  return (
    <KonvaImage
      ref={isSelected ? selectedRef : undefined}
      image={image}
      x={field.x}
      y={field.y}
      width={field.width || 90}
      height={field.height || 90}
      rotation={field.rotation}
      draggable
      onClick={() => onSelect(field.id)}
      onTap={() => onSelect(field.id)}
      onDragEnd={(e) => {
        onFieldUpdate(field.id, { x: e.target.x(), y: e.target.y() });
      }}
      onTransformEnd={(e) => {
        const node = e.target;
        const scaleX = node.scaleX();
        const scaleY = node.scaleY();

        node.scaleX(1);
        node.scaleY(1);
        onFieldUpdate(field.id, {
          x: node.x(),
          y: node.y(),
          width: Math.max(10, node.width() * scaleX),
          height: Math.max(10, node.height() * scaleY),
          rotation: node.rotation(),
        });
      }}
    />
  );
}

function QrCodeField({
  field,
  isSelected,
  selectedRef,
  onSelect,
  onFieldUpdate,
}: {
  field: FieldConfig;
  isSelected: boolean;
  selectedRef: React.MutableRefObject<any>;
  onSelect: (id: string | null) => void;
  onFieldUpdate: (id: string, updates: Partial<FieldConfig>) => void;
}) {
  const size = Math.max(10, field.width || field.height || 100);
  const cell = size / 5;

  return (
    <Group
      ref={isSelected ? selectedRef : undefined}
      x={field.x}
      y={field.y}
      width={size}
      height={size}
      rotation={field.rotation}
      draggable
      onClick={() => onSelect(field.id)}
      onTap={() => onSelect(field.id)}
      onDragEnd={(e) => {
        onFieldUpdate(field.id, { x: e.target.x(), y: e.target.y() });
      }}
      onTransformEnd={(e) => {
        const node = e.target;
        const nextSize = Math.max(20, size * node.scaleX());

        node.scaleX(1);
        node.scaleY(1);
        onFieldUpdate(field.id, {
          x: node.x(),
          y: node.y(),
          width: nextSize,
          height: nextSize,
          rotation: node.rotation(),
        });
      }}
    >
      <Rect width={size} height={size} fill="#fff" stroke="#111827" strokeWidth={1} />
      {[0, 1, 3, 4].map((x) => (
        <Rect key={`a-${x}`} x={x * cell} y={0} width={cell} height={cell} fill="#111827" />
      ))}
      {[0, 2, 4].map((y) => (
        <Rect key={`b-${y}`} x={0} y={y * cell} width={cell} height={cell} fill="#111827" />
      ))}
      <Rect x={cell * 2} y={cell * 2} width={cell} height={cell} fill="#111827" />
      <Rect x={cell * 4} y={cell * 2} width={cell} height={cell} fill="#111827" />
      <Rect x={cell * 2} y={cell * 4} width={cell} height={cell} fill="#111827" />
      <Line points={[cell, cell * 4, cell * 4, cell]} stroke="#111827" strokeWidth={Math.max(1, cell * 0.4)} />
      <Text text="QR" x={0} y={size + 4} width={size} align="center" fontSize={12} fill="#111827" />
    </Group>
  );
}

export default function KonvaEditor({
  fields,
  backgroundUrl,
  selectedField,
  onSelect,
  onFieldMove,
  onFieldUpdate,
  templateVariables,
  orientation = 'landscape',
}: KonvaEditorProps) {
  const [bgImage, setBgImage] = useState<HTMLImageElement | null>(null);
  const transformerRef = useRef<any>(null);
  const selectedRef = useRef<any>(null);

  const CANVAS_WIDTH = orientation === 'landscape' ? 800 : 565;
  const CANVAS_HEIGHT = orientation === 'landscape' ? 565 : 800;

  // Load background image
  useEffect(() => {
    if (backgroundUrl) {
      const img = new window.Image();
      img.crossOrigin = 'anonymous';
      img.src = backgroundUrl;
      img.onload = () => setBgImage(img);
    } else {
      setBgImage(null);
    }
  }, [backgroundUrl]);

  const selected = fields.find((field) => field.id === selectedField);

  // Attach transformer to selected node
  useEffect(() => {
    if (transformerRef.current && selectedRef.current) {
      transformerRef.current.nodes([selectedRef.current]);
      transformerRef.current.getLayer()?.batchDraw();
    }
  }, [selectedField, fields]);

  const getSampleText = (variable: string): string => {
    const v = templateVariables.find((tv) => tv.variable === variable);
    return v ? v.sample : `{{${variable}}}`;
  };

  return (
    <div style={{
      boxShadow: 'var(--shadow-xl)',
      borderRadius: 'var(--radius-lg)',
      overflow: 'hidden',
      background: 'white',
      width: CANVAS_WIDTH,
      height: CANVAS_HEIGHT,
      transition: 'all 0.3s ease',
    }}>
      <Stage
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        style={{ cursor: 'default' }}
        onMouseDown={(e) => {
          // Deselect when clicking empty area
          if (e.target === e.target.getStage()) {
            onSelect(null);
          }
        }}
      >
        <Layer>
          {/* Background */}
          {bgImage ? (
            <KonvaImage
              image={bgImage}
              width={CANVAS_WIDTH}
              height={CANVAS_HEIGHT}
              listening={false}
            />
          ) : (
            <>
              <Rect
                width={CANVAS_WIDTH}
                height={CANVAS_HEIGHT}
                fill="#f8fafc"
                listening={false}
              />
              <Text
                text="Upload gambar background template"
                x={CANVAS_WIDTH / 2 - 150}
                y={CANVAS_HEIGHT / 2 - 10}
                fontSize={16}
                fill="#94a3b8"
                listening={false}
              />
            </>
          )}

          {/* Border */}
          {fields.find(f => f.type === 'border') && (() => {
            const borderField = fields.find(f => f.type === 'border')!;
            const p = borderField.padding || 30;
            return (
              <>
                <Rect
                  x={p}
                  y={p}
                  width={CANVAS_WIDTH - p * 2}
                  height={CANVAS_HEIGHT - p * 2}
                  stroke={borderField.fontColor || '#1e3a8a'}
                  strokeWidth={4}
                  listening={false}
                />
                <Rect
                  x={p + 6}
                  y={p + 6}
                  width={CANVAS_WIDTH - (p + 6) * 2}
                  height={CANVAS_HEIGHT - (p + 6) * 2}
                  stroke={borderField.fontColor || '#1e3a8a'}
                  strokeWidth={1}
                  listening={false}
                />
              </>
            );
          })()}

          {/* Placed Fields */}
          {fields.filter(f => f.type !== 'border').map((field) => {
            const isSelected = selectedField === field.id;
            if (field.type === 'image') {
              return (
                <ImageField
                  key={field.id}
                  field={field}
                  isSelected={isSelected}
                  selectedRef={selectedRef}
                  onSelect={onSelect}
                  onFieldUpdate={onFieldUpdate}
                />
              );
            }

            if (field.type === 'qrcode') {
              return (
                <QrCodeField
                  key={field.id}
                  field={field}
                  isSelected={isSelected}
                  selectedRef={selectedRef}
                  onSelect={onSelect}
                  onFieldUpdate={onFieldUpdate}
                />
              );
            }

            return (
              <Text
                key={field.id}
                ref={isSelected ? selectedRef : undefined}
                text={getSampleText(field.variable)}
                x={field.x}
                y={field.y}
                fontSize={field.fontSize}
                fontFamily={field.fontFamily}
                fontStyle={field.fontWeight === 'bold' ? 'bold' : 'normal'}
                fill={field.fontColor}
                align={field.textAlign as any}
                width={field.maxWidth}
                rotation={field.rotation}
                draggable
                onClick={() => onSelect(field.id)}
                onTap={() => onSelect(field.id)}
                onDragEnd={(e) => {
                  onFieldMove(field.id, e.target.x(), e.target.y());
                }}
                onTransformEnd={(e) => {
                  const node = e.target;
                  const scaleX = node.scaleX();
                  const nextWidth = Math.max(50, node.width() * scaleX);

                  node.scaleX(1);
                  onFieldUpdate(field.id, {
                    x: node.x(),
                    y: node.y(),
                    maxWidth: nextWidth,
                    rotation: node.rotation(),
                  });
                }}
                // Visual feedback
                stroke={isSelected ? '#6366f1' : undefined}
                strokeWidth={isSelected ? 0.5 : 0}
                shadowColor={isSelected ? '#6366f1' : undefined}
                shadowBlur={isSelected ? 4 : 0}
                shadowOpacity={isSelected ? 0.3 : 0}
              />
            );
          })}

          {/* Transformer for selected field */}
          {selectedField && (
            <Transformer
              ref={transformerRef}
              rotateEnabled={true}
              enabledAnchors={selected?.type === 'image' || selected?.type === 'qrcode'
                ? ['top-left', 'top-right', 'bottom-left', 'bottom-right']
                : ['middle-left', 'middle-right']}
              boundBoxFunc={(oldBox, newBox) => {
                if (newBox.width < 10 || newBox.height < 10) return oldBox;
                return newBox;
              }}
            />
          )}
        </Layer>
      </Stage>
    </div>
  );
}
