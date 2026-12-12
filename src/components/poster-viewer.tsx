"use client";

import Image from "next/image";
import { Dialog } from "radix-ui";
import { CloseIcon } from "./icons";

type Props = { src: string; title: string };

/** 상세 포스터. 연회색 판 가로를 채우고 높이는 사진 비율대로(화면 70%까지). 누르면 어둡게 덮은 화면 가운데에 사진을 원래 크기(화면보다 크면 화면에 맞게)로 띄우고, 바깥·닫기·Esc로 닫는다 */
export function PosterViewer({ src, title }: Props) {
  return (
    <Dialog.Root>
      <Dialog.Trigger aria-label="사진 크게 보기" className="block w-full cursor-zoom-in">
        <Image
          src={src}
          unoptimized
          alt=""
          width={0}
          height={0}
          priority
          sizes="(min-width: 768px) 540px, 100vw"
          className="mx-auto h-auto max-h-[70dvh] w-full object-contain"
        />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-scrim" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 -translate-x-1/2 -translate-y-1/2">
          <Dialog.Title className="sr-only">{title} 사진</Dialog.Title>
          <Dialog.Description className="sr-only">사진 전체</Dialog.Description>
          <Image
            src={src}
            unoptimized
            alt={`${title} 사진`}
            width={0}
            height={0}
            sizes="100vw"
            className="h-auto max-h-[calc(100dvh-112px)] w-auto max-w-[calc(100vw-32px)] rounded-md"
          />
          <Dialog.Close
            aria-label="닫기"
            className="absolute right-0 bottom-full mb-1 flex size-11 items-center justify-center text-surface"
          >
            <CloseIcon />
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
