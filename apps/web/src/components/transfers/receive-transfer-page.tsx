import { ReceiveTransfer } from "./receive-transfer";
import { TransferCard, transferPanelClass } from "./transfer-card";

export function ReceiveTransferPage() {
  return (
    <main className="site-container py-10 sm:py-16">
      <div className="mx-auto max-w-[50rem]">
        <header className="mb-7 text-center sm:mb-10">
          <h1 className="text-[clamp(2.4rem,6.6vw,4.75rem)] leading-[0.98] font-semibold tracking-[-0.065em]">
            Recevoir{" "}
            <em className="inline-block font-serif text-[1.14em] leading-none font-normal tracking-[-0.04em] text-primary">
              des fichiers.
            </em>
          </h1>
          <p className="mx-auto mt-3 max-w-[43ch] text-sm leading-relaxed text-muted-foreground sm:text-base">
            Téléchargez les fichiers sur cet appareil, sans compte.
          </p>
        </header>

        <TransferCard>
          <div className={transferPanelClass}>
            <ReceiveTransfer />
          </div>
        </TransferCard>
      </div>
    </main>
  );
}
