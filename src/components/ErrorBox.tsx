export default function ErrorBox({ message }: { message: string }) {
  return (
    <div className="rounded-lg border border-iris bg-plum p-5 text-sm text-mute">
      <p className="font-medium text-ink">Datanya belum bisa dimuat</p>
      <p className="mt-1">{message}</p>
    </div>
  );
}
