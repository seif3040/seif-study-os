import { extensionArchive, extensionDownloadName, extensionReleaseNotes, extensionVersion } from "@shared/extensionRelease";

export default function ExtensionDownloadLink({ className }: { className: string }) {
  return (
    <div className="grid justify-items-start gap-1">
      <a
        className={className}
        href={import.meta.env.DEV ? "/" + extensionArchive : "/assets/" + extensionDownloadName}
        download={extensionDownloadName}
      >
        نزّل إضافة المتصفح <bdi>v{extensionVersion}</bdi>
      </a>
      <details className="text-xs text-muted-foreground">
        <summary className="cursor-pointer">إيه الجديد في 1.9؟</summary>
        <ul className="mt-1 list-inside list-disc space-y-1">
          {extensionReleaseNotes.map(note => <li key={note}>{note}</li>)}
        </ul>
      </details>
    </div>
  );
}
