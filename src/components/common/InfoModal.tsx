"use client";

import Button from "./Button";
import { Info } from "lucide-react";

type InfoModalProps = {
  open: boolean;
  title: string;
  message: string;
  onClose: () => void;
};

const InfoModal = ({
  open,
  title,
  message,
  onClose,
}: InfoModalProps) => {
  if (!open) return null;

  return (
    <div className="et-backdrop" role="dialog" aria-modal="true">
      <div
        className="et-modal max-w-md"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-8 pt-8 pb-6 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F1ECFA]">
            <Info className="h-7 w-7 text-[#6A3DB0]" />
          </div>

          <h2 className="mt-5 font-[family-name:var(--font-display)] text-[20px] font-semibold text-[#221A30]">
            {title}
          </h2>

          <p className="mt-3 text-[15px] leading-6 text-[#6C6580]">
            {message}
          </p>

          <Button
            onClick={onClose}
            className="mt-8"
          >
            OK
          </Button>
        </div>
      </div>
    </div>
  );
};

export default InfoModal;