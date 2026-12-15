// Adapted from Meteors, copyright Magic UI, MIT: https://github.com/magicuidesign/magicui/blob/main/LICENSE.md.
export function Meteors() {
  return (
    <span className="pointer-events-none absolute right-[24%] top-[54%] hidden size-0.5 rounded-full bg-white shadow-[0_0_3px_#fff8] opacity-0 motion-safe:animate-shoot motion-safe:sm:block [animation-delay:2s]">
      <span className="absolute right-0 top-1/2 h-px w-14 -translate-y-1/2 bg-linear-to-r from-transparent to-white" />
    </span>
  );
}
