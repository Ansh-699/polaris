"use client";

import { useEffect, useRef, useState } from "react";
import { Maximize, Monitor, Smartphone, Tablet } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const devices = [
  { name: "Responsive", width: 0, height: 0, icon: Maximize },
  { name: "Desktop", width: 1440, height: 900, icon: Monitor },
  { name: "Tablet", width: 768, height: 1024, icon: Tablet },
  { name: "Mobile", width: 390, height: 844, icon: Smartphone },
];

export function DevicePicker({ value, onChange }: { value: string; onChange: (device: string) => void }) {
  const Icon = devices.find(device => device.name === value)!.icon;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" title={`Viewport: ${value}`} aria-label={`Viewport: ${value}`}>
          <Icon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
          {devices.map(({ name, width, height, icon: Icon }) => (
            <DropdownMenuRadioItem key={name} value={name}>
              <Icon /> {name}
              {width > 0 && <span className="ml-auto pl-3 font-mono text-xs text-muted-foreground">{width} × {height}</span>}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function PreviewFrame({ url, device }: { url: string; device: string }) {
  const viewport = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const { width, height } = devices.find(item => item.name === device)!;

  useEffect(() => {
    if (!width) return;
    const observer = new ResizeObserver(([{ contentRect }]) => {
      setScale(Math.min(1, contentRect.width / width, contentRect.height / height));
    });
    observer.observe(viewport.current!);
    return () => observer.disconnect();
  }, [width, height]);

  return (
    <div ref={viewport} className="flex size-full items-center justify-center overflow-hidden bg-muted">
      <iframe
        src={url}
        title="Preview"
        referrerPolicy="no-referrer"
        className="size-full max-w-none shrink-0 border-0 bg-white"
        style={width ? { width, height, transform: `scale(${scale})` } : undefined}
      />
    </div>
  );
}
