"use client";

import { useState } from "react";
import ky from "ky";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FaReact, FaNodeJs, FaHtml5 } from "react-icons/fa";
import { SiTailwindcss, SiTypescript } from "react-icons/si";
import { FileIcon } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import {
  PromptInput,
  PromptInputBody,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTools,
} from "@/components/ai-elements/prompt-input";

import { Id } from "../../../../convex/_generated/dataModel";

import { useCreateProject } from "../hooks/use-projects";

const aiEnabled = process.env.NEXT_PUBLIC_AI_ENABLED === "true";

const choices = [
  ["react", "React + Vite", FaReact],
  ["typescript", "React + TS", SiTypescript],
  ["tailwind", "Tailwind CSS", SiTailwindcss],
  ["html", "HTML + JS", FaHtml5],
  ["node", "Node.js", FaNodeJs],
  ["blank", "Blank", FileIcon],
] as const;

interface NewProjectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const NewProjectDialog = ({
  open,
  onOpenChange,
}: NewProjectDialogProps) => {
  const router = useRouter();
  const createProject = useCreateProject();
  const [input, setInput] = useState("");
  const [template, setTemplate] = useState<(typeof choices)[number][0]>("react");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    const text = input.trim();
    if (!text || isSubmitting) return;

    setIsSubmitting(true);

    try {
      const projectId = aiEnabled
        ? await ky
            .post("/api/projects/create-with-prompt", { json: { prompt: text } })
            .json<{ projectId: Id<"projects"> }>()
            .then((result) => result.projectId)
        : await createProject({ name: text, template });

      toast.success("Project created");
      onOpenChange(false);
      setInput("");
      setTemplate("react");
      router.push(`/projects/${projectId}`);
    } catch {
      toast.error("Unable to create project");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!aiEnabled) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>New project</DialogTitle>
            <DialogDescription>Choose a starter or begin with an empty folder.</DialogDescription>
          </DialogHeader>
          <form className="grid gap-4" onSubmit={(event) => {
            event.preventDefault();
            void handleSubmit();
          }}>
            <label className="grid gap-2 text-sm">
              Project name
              <Input autoFocus required maxLength={100} placeholder="My project"
                value={input} onChange={(event) => setInput(event.target.value)} />
            </label>
            <fieldset className="grid grid-cols-2 gap-2">
              <legend className="mb-2 text-sm">Template</legend>
              {choices.map(([option, label, Icon]) => (
                <label key={option} className="flex cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm has-checked:border-blue-400 has-checked:bg-blue-500/10 has-focus-visible:ring-2">
                  <input className="sr-only" type="radio" name="template" value={option}
                    checked={option === template} onChange={() => setTemplate(option)} />
                  <Icon className="size-5 text-sky-300" />{label}
                </label>
              ))}
            </fieldset>
            <Button disabled={!input.trim() || isSubmitting} type="submit">
              {isSubmitting ? "Creating…" : "Create project"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent 
        showCloseButton={false}
        className="sm:max-w-lg p-0"
      >
        <DialogHeader className="sr-only">
          <DialogTitle>New project</DialogTitle>
          <DialogDescription>
            Describe what to build.
          </DialogDescription>
        </DialogHeader>
        <PromptInput onSubmit={handleSubmit} className="border-none!">
          <PromptInputBody>
            <PromptInputTextarea
              aria-label="Project description"
              placeholder="Ask Polaris to build..."
              onChange={(e) => setInput(e.target.value)}
              value={input}
              disabled={isSubmitting}
            />
          </PromptInputBody>
          <PromptInputFooter>
             <PromptInputTools />
             <PromptInputSubmit aria-label="Create project" disabled={!input.trim() || isSubmitting} />
          </PromptInputFooter>
        </PromptInput>
      </DialogContent>
    </Dialog>
  );
};
