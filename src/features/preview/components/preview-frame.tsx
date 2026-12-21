"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Maximize, Monitor, Ratio, RotateCw, Smartphone, Tablet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export type Viewport = { width: number; height: number };
export const responsive = { width: 0, height: 0 };
const devices = [
  { name: "Responsive", ...responsive, icon: Maximize },
  { name: "Desktop", width: 1440, height: 900, icon: Monitor },
  { name: "Tablet", width: 768, height: 1024, icon: Tablet },
  { name: "Mobile", width: 390, height: 844, icon: Smartphone },
];

export function DevicePicker({ value, onChange }: { value: Viewport; onChange: (device: Viewport) => void }) {
  const [open, setOpen] = useState(false);
  const preset = devices.find(({ width, height }) => width === value.width && height === value.height);
  const Icon = preset?.icon ?? Ratio;
  const label = "Viewport: " + (preset?.name ?? `${value.width} × ${value.height}`);

  function apply(size: Viewport) {
    onChange(size);
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" title={label} aria-label={label}>
          <Icon />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" aria-label="Preview size" className="max-h-[85dvh] max-w-[95vw] overflow-auto p-2">
        {devices.map(({ name, width, height, icon: Device }) => (
          <Button key={name} variant="ghost" className="w-full justify-start aria-pressed:bg-accent"
            aria-pressed={name === preset?.name} onClick={() => apply({ width, height })}>
            <Device />{name}
            <span className="ml-auto font-mono text-xs text-muted-foreground">{width ? `${width} × ${height}` : "Fit pane"}</span>
            {name === preset?.name && <Check />}
          </Button>
        ))}
        <form className="mt-2 grid grid-cols-2 gap-2 border-t px-2 pt-3 pb-1 text-xs" onSubmit={event => {
          event.preventDefault();
          const fields = new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter);
          const width = Number(fields.get("width"));
          const height = Number(fields.get("height"));
          apply(fields.has("rotate") ? { width: height, height: width } : { width, height });
        }}>
          <label>Width (px)
            <Input name="width" type="number" min={100} max={4096} required defaultValue={value.width || 390} className="mt-1" />
          </label>
          <label>Height (px)
            <Input name="height" type="number" min={100} max={4096} required defaultValue={value.height || 844} className="mt-1" />
          </label>
          <Button type="submit" size="sm" className="col-start-2 row-start-2">Apply</Button>
          <Button type="submit" name="rotate" variant="outline" size="sm" className="col-start-1 row-start-2"><RotateCw />Rotate</Button>
        </form>
      </PopoverContent>
    </Popover>
  );
}

export function PreviewFrame({ device: { width, height }, children }: { device: Viewport; children: React.ReactNode }) {
  const viewport = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    if (!width) return;
    const observer = new ResizeObserver(([{ contentRect }]) => {
      setScale(Math.min(1, contentRect.width / width, contentRect.height / height));
    });
    observer.observe(viewport.current!);
    return () => observer.disconnect();
  }, [width, height]);

  return (
    <div ref={viewport} className="flex size-full items-center justify-center overflow-hidden">
      <div className="size-full shrink-0" style={width ? { width, height, transform: `scale(${scale})` } : undefined}>
        {children}
      </div>
    </div>
  );
}
