import React from 'react';
import Image from 'next/image';
import { proxiedImage } from '@/lib/imageProxy';

interface NameProps {
  profilePic?: string | null;
  firstName?: string;
  lastName?: string;
  email?: string;
  description?: string;
}

export default function Name({ profilePic, firstName, lastName, email, description }: NameProps) {
  const showAvatar =
    profilePic !== undefined &&
    profilePic !== null &&
    profilePic.trim() !== "";

  const initials = `${firstName || ""} ${lastName || ""}`
    .trim()
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase())
    .slice(0, 2)
    .join("");

  return (
    <div className="flex items-center gap-3">
      {showAvatar ? (
        <Image
          src={proxiedImage(profilePic)!}
          width={48}
          height={48}
          className="w-10 h-10 rounded-full object-cover ring-2 ring-white shadow-[0_0_0_1px_#E8E4EF] shrink-0"
          alt="avatar"
        />
      ) : (
        <div className="w-10 h-10 rounded-full bg-[#F1ECFA] text-[#552F92] flex items-center justify-center font-[family-name:var(--font-display)] font-semibold text-[13px] shrink-0">
          {initials || "U"}
        </div>
      )}
      <div className="min-w-0 flex-1 flex flex-col justify-center">
        <p className="text-[14.5px] font-semibold text-[#221A30] leading-tight truncate">
          {`${firstName || ''} ${lastName || ''}`.trim() || 'Unknown'}
        </p>
        {email && (
          <p className="text-[13px] text-[#6C6580] mt-0.5 break-words">
            {email}
          </p>
        )}
        {description && (
          <p
            className="text-[13px] text-gray-500 mt-1 overflow-hidden text-ellipsis break-words"
            style={{
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
            }}
            title={description}
          >
            {description.replace(/<[^>]*>/g, "")}
          </p>
        )}
      </div>
    </div>
  );
}