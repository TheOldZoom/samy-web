"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field as FormField, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { MessageColorPicker } from "@/components/message-color-picker";

import {
  ArrowDown,
  ArrowUp,
  Image as ImageIcon,
  Images,
  Layers3,
  Link2,
  Minus,
  Plus,
  Rows3,
  Trash2,
  Type,
} from "lucide-react";
import {
  cloneCv2Containers,
  createBuilderItemId,
  cv2Examples,
  maxSectionTexts,
  maxThumbnailAltLength,
  type Cv2Block,
  type Cv2Container,
} from "@/lib/builder-script";

const inputClass = "bg-background text-sm";
const blockTypes = [
  { kind: "text", label: "Text", icon: Type },
  { kind: "separator", label: "Divider", icon: Minus },
  { kind: "section", label: "Section", icon: Rows3 },
  { kind: "media", label: "Gallery", icon: Images },
  { kind: "button", label: "Link", icon: Link2 },
] as const;
const blockLabels: Record<Cv2Block["kind"], string> = {
  text: "Text block",
  separator: "Divider",
  section: "Section",
  media: "Media gallery",
  button: "Link button",
};

function makeBlock(kind: Cv2Block["kind"]): Cv2Block {
  const id = createBuilderItemId();
  if (kind === "text") return { id, kind, text: "Write something here" };
  if (kind === "separator")
    return { id, kind, spacing: "small", hidden: false };
  if (kind === "section")
    return {
      id,
      kind,
      texts: ["**Section title**", "Add section details here."],
      accessory: "thumbnail",
      buttonLabel: "Open link",
      buttonUrl: "https://discord.com",
      thumbnailUrl: "https://cdn.discordapp.com/embed/avatars/0.png",
    };
  if (kind === "media")
    return {
      id,
      kind,
      urls: ["https://cdn.discordapp.com/embed/avatars/0.png"],
    };
  return { id, kind: "button", label: "Open link", url: "https://discord.com" };
}

function InputLabel({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <FormField className="gap-1.5">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {children}
    </FormField>
  );
}

function moveItem<T>(items: T[], index: number, direction: -1 | 1) {
  const nextIndex = index + direction;
  if (nextIndex < 0 || nextIndex >= items.length) return items;
  const next = [...items];
  [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
  return next;
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-xs text-foreground">
      <Switch checked={checked} onCheckedChange={onChange} />
      {label}
    </label>
  );
}

export function Cv2Editor({
  containers,
  onChange,
}: {
  containers: Cv2Container[];
  onChange: (next: Cv2Container[]) => void;
}) {
  function changeContainer(id: string, next: Cv2Container) {
    onChange(
      containers.map((container) => (container.id === id ? next : container)),
    );
  }
  function changeBlock(container: Cv2Container, next: Cv2Block) {
    changeContainer(container.id, {
      ...container,
      blocks: container.blocks.map((block) =>
        block.id === next.id ? next : block,
      ),
    });
  }
  function moveBlock(
    container: Cv2Container,
    index: number,
    direction: -1 | 1,
  ) {
    changeContainer(container.id, {
      ...container,
      blocks: moveItem(container.blocks, index, direction),
    });
  }
  return (
    <div className="grid gap-6 border-t border-border pt-6">
      <div>
        <div className="flex items-center gap-2">
          <Layers3 className="size-5 text-muted-foreground" />
          <h3 className="text-lg text-foreground">Components V2 layout</h3>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          Build in order. Each container holds text, dividers, sections, media,
          and links.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {cv2Examples.map((example) => (
          <Button
            key={example.name}
            type="button"
            onClick={() => onChange(cloneCv2Containers(example.containers))}
            variant="outline"
            className="h-auto flex-col items-start gap-0.5 whitespace-normal px-3 py-2.5 text-left"
          >
            <span className="block text-xs font-semibold text-foreground">
              {example.name}
            </span>
            <span className="mt-0.5 block text-[11px] leading-tight text-muted-foreground">
              {example.description}
            </span>
          </Button>
        ))}
      </div>
      {containers.map((container, containerIndex) => (
        <div
          key={container.id}
          className="rounded-xl border border-border bg-card p-4 sm:p-5"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <h4 className="text-base font-semibold">
                Message card {containerIndex + 1}
              </h4>
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              type="button"
              disabled={containers.length === 1}
              aria-label={`Remove container ${containerIndex + 1}`}
              onClick={() =>
                onChange(containers.filter((item) => item.id !== container.id))
              }
              className="rounded-full p-2 text-muted-foreground hover:bg-white/10 hover:text-white disabled:opacity-30"
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
          <div className="mt-4">
            <InputLabel
              id={`container-color-${container.id}`}
              label="Accent color"
            >
              <MessageColorPicker
                id={`container-color-${container.id}`}
                label={`Message card ${containerIndex + 1} accent color`}
                value={container.color}
                onChange={(color) =>
                  changeContainer(container.id, { ...container, color })
                }
              />
            </InputLabel>
          </div>
          <div className="mt-5 grid gap-3">
            {container.blocks.map((block, index) => (
              <div
                key={block.id}
                className="rounded-xl border border-border bg-background p-3.5 sm:p-4"
              >
                <div className="mb-3 flex items-center justify-between gap-3">
                  <strong className="text-xs text-foreground">
                    {index + 1}. {blockLabels[block.kind]}
                  </strong>
                  <div className="flex items-center">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      type="button"
                      disabled={index === 0}
                      aria-label={`Move ${blockLabels[block.kind]} up`}
                      onClick={() => moveBlock(container, index, -1)}
                      className="rounded-md p-1.5 text-muted-foreground hover:bg-white/10 disabled:opacity-30"
                    >
                      <ArrowUp className="size-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      type="button"
                      disabled={index === container.blocks.length - 1}
                      aria-label={`Move ${blockLabels[block.kind]} down`}
                      onClick={() => moveBlock(container, index, 1)}
                      className="rounded-md p-1.5 text-muted-foreground hover:bg-white/10 disabled:opacity-30"
                    >
                      <ArrowDown className="size-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      type="button"
                      aria-label={`Remove ${blockLabels[block.kind]}`}
                      onClick={() =>
                        changeContainer(container.id, {
                          ...container,
                          blocks: container.blocks.filter(
                            (item) => item.id !== block.id,
                          ),
                        })
                      }
                      className="rounded-md p-1.5 text-muted-foreground hover:bg-white/10 hover:text-danger"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
                {block.kind === "text" && (
                  <InputLabel
                    id={`text-${block.id}`}
                    label="Text (Discord markdown supported)"
                  >
                    <Textarea
                      id={`text-${block.id}`}
                      className={`${inputClass} min-h-20 resize-y`}
                      maxLength={4000}
                      value={block.text}
                      onChange={(event) =>
                        changeBlock(container, {
                          ...block,
                          text: event.target.value,
                        })
                      }
                      placeholder="# Heading or a sentence"
                    />
                  </InputLabel>
                )}
                {block.kind === "separator" && (
                  <div className="flex flex-wrap items-center gap-3">
                    <InputLabel
                      id={`divider-spacing-${block.id}`}
                      label="Spacing"
                    >
                      <Select
                        value={block.spacing}
                        onValueChange={(value) =>
                          changeBlock(container, {
                            ...block,
                            spacing: value as typeof block.spacing,
                          })
                        }
                      >
                        <SelectTrigger id={`divider-spacing-${block.id}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent position="popper" align="start">
                          <SelectGroup>
                            <SelectItem value="small">Small</SelectItem>
                            <SelectItem value="large">Large</SelectItem>
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </InputLabel>
                    <FormField
                      orientation="horizontal"
                      className="w-fit self-end pb-2"
                    >
                      <Switch
                        id={`divider-hidden-${block.id}`}
                        checked={block.hidden}
                        onCheckedChange={(hidden) =>
                          changeBlock(container, {
                            ...block,
                            hidden,
                          })
                        }
                      />
                      <FieldLabel htmlFor={`divider-hidden-${block.id}`}>
                        Hide divider line
                      </FieldLabel>
                    </FormField>
                  </div>
                )}
                {block.kind === "section" && (
                  <div className="grid gap-3">
                    <p className="text-[11px] text-muted-foreground">
                      A Discord section can have up to three text blocks and one
                      accessory.
                    </p>
                    {block.texts.map((text, textIndex) => (
                      <div
                        key={textIndex}
                        className="grid gap-1.5 rounded-lg border border-border p-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor={`section-text-${block.id}-${textIndex}`}
                            className="text-xs font-semibold text-foreground"
                          >
                            Section text {textIndex + 1}
                          </label>
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              type="button"
                              aria-label={`Move section text ${textIndex + 1} up`}
                              disabled={textIndex === 0}
                              onClick={() =>
                                changeBlock(container, {
                                  ...block,
                                  texts: moveItem(block.texts, textIndex, -1),
                                })
                              }
                              className="rounded-md p-1.5 text-muted-foreground hover:bg-white/10 disabled:opacity-30"
                            >
                              <ArrowUp className="size-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              type="button"
                              aria-label={`Move section text ${textIndex + 1} down`}
                              disabled={textIndex === block.texts.length - 1}
                              onClick={() =>
                                changeBlock(container, {
                                  ...block,
                                  texts: moveItem(block.texts, textIndex, 1),
                                })
                              }
                              className="rounded-md p-1.5 text-muted-foreground hover:bg-white/10 disabled:opacity-30"
                            >
                              <ArrowDown className="size-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              type="button"
                              aria-label={`Remove section text ${textIndex + 1}`}
                              disabled={block.texts.length === 1}
                              onClick={() =>
                                changeBlock(container, {
                                  ...block,
                                  texts: block.texts.filter(
                                    (_, index) => index !== textIndex,
                                  ),
                                })
                              }
                              className="rounded-md p-1.5 text-muted-foreground hover:bg-white/10 hover:text-danger disabled:opacity-30"
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </div>
                        </div>
                        <Textarea
                          id={`section-text-${block.id}-${textIndex}`}
                          className={`${inputClass} min-h-16 resize-y`}
                          maxLength={4000}
                          value={text}
                          placeholder="Write a text block"
                          onChange={(event) =>
                            changeBlock(container, {
                              ...block,
                              texts: block.texts.map((value, index) =>
                                index === textIndex
                                  ? event.target.value
                                  : value,
                              ),
                            })
                          }
                        />
                      </div>
                    ))}
                    <Button
                      variant="outline"
                      size="sm"
                      type="button"
                      disabled={block.texts.length >= maxSectionTexts}
                      onClick={() =>
                        changeBlock(container, {
                          ...block,
                          texts: [...block.texts, ""],
                        })
                      }
                      className="inline-flex w-fit items-center gap-1 rounded-md border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-white/10 disabled:opacity-40"
                    >
                      <Plus className="size-3.5" aria-hidden /> Add section text
                    </Button>
                    <InputLabel
                      id={`section-accessory-${block.id}`}
                      label="Accessory"
                    >
                      <Select
                        value={block.accessory}
                        onValueChange={(value) =>
                          changeBlock(container, {
                            ...block,
                            accessory: value as typeof block.accessory,
                          })
                        }
                      >
                        <SelectTrigger
                          id={`section-accessory-${block.id}`}
                          className={inputClass}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent position="popper" align="start">
                          <SelectGroup>
                            <SelectItem value="none">Text only</SelectItem>
                            <SelectItem value="button">Link button</SelectItem>
                            <SelectItem value="thumbnail">
                              Thumbnail image
                            </SelectItem>
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </InputLabel>
                    {block.accessory === "thumbnail" && (
                      <>
                        <InputLabel
                          id={`section-thumb-${block.id}`}
                          label="Thumbnail URL"
                        >
                          <Input
                            id={`section-thumb-${block.id}`}
                            type="url"
                            className={inputClass}
                            value={block.thumbnailUrl}
                            placeholder="https://example.com/image.png"
                            onChange={(event) =>
                              changeBlock(container, {
                                ...block,
                                thumbnailUrl: event.target.value,
                              })
                            }
                          />
                        </InputLabel>
                        <InputLabel
                          id={`section-thumb-alt-${block.id}`}
                          label="Thumbnail alt text"
                        >
                          <Input
                            id={`section-thumb-alt-${block.id}`}
                            className={inputClass}
                            value={block.thumbnailAlt ?? ""}
                            maxLength={maxThumbnailAltLength}
                            onChange={(event) =>
                              changeBlock(container, {
                                ...block,
                                thumbnailAlt: event.target.value,
                              })
                            }
                          />
                        </InputLabel>
                        <Toggle
                          label="Mark thumbnail as spoiler"
                          checked={Boolean(block.thumbnailSpoiler)}
                          onChange={(thumbnailSpoiler) =>
                            changeBlock(container, {
                              ...block,
                              thumbnailSpoiler,
                            })
                          }
                        />
                      </>
                    )}
                    {block.accessory === "button" && (
                      <div className="grid gap-3 sm:grid-cols-2">
                        <InputLabel
                          id={`section-button-label-${block.id}`}
                          label="Button text"
                        >
                          <Input
                            id={`section-button-label-${block.id}`}
                            className={inputClass}
                            value={block.buttonLabel}
                            maxLength={80}
                            onChange={(event) =>
                              changeBlock(container, {
                                ...block,
                                buttonLabel: event.target.value,
                              })
                            }
                            placeholder="Open link"
                          />
                        </InputLabel>
                        <InputLabel
                          id={`section-button-url-${block.id}`}
                          label="Destination URL"
                        >
                          <Input
                            id={`section-button-url-${block.id}`}
                            type="url"
                            className={inputClass}
                            value={block.buttonUrl}
                            onChange={(event) =>
                              changeBlock(container, {
                                ...block,
                                buttonUrl: event.target.value,
                              })
                            }
                            placeholder="https://example.com"
                          />
                        </InputLabel>
                        <div className="sm:col-span-2">
                          <Toggle
                            label="Disable link button"
                            checked={Boolean(block.buttonDisabled)}
                            onChange={(buttonDisabled) =>
                              changeBlock(container, {
                                ...block,
                                buttonDisabled,
                              })
                            }
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}
                {block.kind === "media" && (
                  <div className="grid gap-3">
                    <p className="text-[11px] text-muted-foreground">
                      Add up to 10 image URLs. Samy displays them as a gallery.
                    </p>
                    {block.urls.map((url, urlIndex) => (
                      <div key={urlIndex} className="flex items-end gap-2">
                        <div className="min-w-0 flex-1">
                          <InputLabel
                            id={`media-${block.id}-${urlIndex}`}
                            label={`Image ${urlIndex + 1} URL`}
                          >
                            <Input
                              id={`media-${block.id}-${urlIndex}`}
                              type="url"
                              className={inputClass}
                              value={url}
                              onChange={(event) =>
                                changeBlock(container, {
                                  ...block,
                                  urls: block.urls.map((item, itemIndex) =>
                                    itemIndex === urlIndex
                                      ? event.target.value
                                      : item,
                                  ),
                                })
                              }
                              placeholder="https://example.com/image.png"
                            />
                          </InputLabel>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          type="button"
                          aria-label={`Remove image ${urlIndex + 1}`}
                          disabled={block.urls.length === 1}
                          onClick={() =>
                            changeBlock(container, {
                              ...block,
                              urls: block.urls.filter(
                                (_, itemIndex) => itemIndex !== urlIndex,
                              ),
                            })
                          }
                          className="mb-1 rounded-lg p-2 text-muted-foreground hover:bg-white/10 disabled:opacity-30"
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    ))}
                    <Button
                      variant="outline"
                      size="sm"
                      type="button"
                      disabled={block.urls.length >= 10}
                      onClick={() =>
                        changeBlock(container, {
                          ...block,
                          urls: [...block.urls, ""],
                        })
                      }
                      className="inline-flex w-fit items-center gap-1 rounded-md border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-white/10 disabled:opacity-40"
                    >
                      <Plus className="size-3.5" /> Add image
                    </Button>
                  </div>
                )}
                {block.kind === "button" && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <InputLabel
                      id={`button-label-${block.id}`}
                      label="Button text"
                    >
                      <Input
                        id={`button-label-${block.id}`}
                        className={inputClass}
                        value={block.label}
                        maxLength={80}
                        onChange={(event) =>
                          changeBlock(container, {
                            ...block,
                            label: event.target.value,
                          })
                        }
                        placeholder="Open link"
                      />
                    </InputLabel>
                    <InputLabel
                      id={`button-url-${block.id}`}
                      label="Destination URL"
                    >
                      <Input
                        id={`button-url-${block.id}`}
                        type="url"
                        className={inputClass}
                        value={block.url}
                        onChange={(event) =>
                          changeBlock(container, {
                            ...block,
                            url: event.target.value,
                          })
                        }
                        placeholder="https://example.com"
                      />
                    </InputLabel>
                    <div className="sm:col-span-2">
                      <Toggle
                        label="Disable link button"
                        checked={Boolean(block.disabled)}
                        onChange={(disabled) =>
                          changeBlock(container, { ...block, disabled })
                        }
                      />
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="mt-4">
            <p className="mb-2 text-xs font-semibold text-muted-foreground">
              Add to this container
            </p>
            <div className="flex flex-wrap gap-2">
              {blockTypes.map(({ kind, label, icon: Icon }) => (
                <Button
                  variant="outline"
                  size="sm"
                  key={kind}
                  type="button"
                  onClick={() =>
                    changeContainer(container.id, {
                      ...container,
                      blocks: [...container.blocks, makeBlock(kind)],
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-secondary px-3 py-2 text-xs font-semibold text-foreground transition hover:border-white/30 hover:bg-secondary"
                >
                  <Icon className="size-3.5" />
                  {label}
                </Button>
              ))}
            </div>
          </div>
        </div>
      ))}
      <Button
        variant="outline"
        type="button"
        onClick={() =>
          onChange([
            ...containers,
            {
              id: createBuilderItemId(),
              color: "#a887ff",
              blocks: [makeBlock("text")],
            },
          ])
        }
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-card px-4 py-4 text-sm font-semibold text-foreground transition hover:bg-secondary"
      >
        <Plus className="size-4" /> Add another container
      </Button>
      <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
        <ImageIcon className="mt-0.5 size-3.5 shrink-0" /> Use a gallery block
        for full-size images.
      </p>
    </div>
  );
}
