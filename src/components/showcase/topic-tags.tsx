"use client";

import { TagPicker } from "../ui/tag-picker";

const maxTags = 5;
const maxTagLength = 24;

export function ShowcaseTopicTags({
  tags,
  suggestions,
  onChange,
  disabled,
}: {
  tags: string[];
  suggestions: string[];
  onChange: (tags: string[]) => void;
  disabled: boolean;
}) {
  return (
    <TagPicker
      label="Topic tags"
      values={tags}
      options={suggestions.map((tag) => ({ value: tag, label: tag }))}
      onChange={onChange}
      disabled={disabled}
      addLabel="Add tag"
      placeholder="Search or create a tag"
      popoverLabel="Add a topic tag"
      commandLabel="Topic tags"
      optionGroupLabel="Showcase tags"
      emptyMessage={(query, values) =>
        values.includes(query) ? "Tag already added." : "Type to create a tag."
      }
      description={`${tags.length}/${maxTags} tags. Up to ${maxTagLength} characters per tag.`}
      maxValues={maxTags}
      maxValueLength={maxTagLength}
      createValue={(query) => query.trim().replace(/\s+/g, " ").toLowerCase()}
    />
  );
}
