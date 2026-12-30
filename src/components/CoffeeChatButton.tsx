"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Button } from "./Button";
import { CoffeeForm } from "./CoffeeForm";

/** The button that opens the coffee chat request form in a dialog. */
export function CoffeeChatButton() {
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <Button>For a coffee chat</Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[150] bg-black/30 backdrop-blur-sm" />
        <Dialog.Content
          // Closing discards the answers, so a stray click outside must not do it.
          onInteractOutside={(e) => e.preventDefault()}
          className="fixed top-1/2 left-1/2 z-[200] flex max-h-[85dvh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col rounded-lg border border-gray-300 bg-page-bg outline-none"
        >
          <div className="flex items-center justify-between gap-4 px-6 pt-5 pb-4">
            <Dialog.Title className="font-heading tracking-heading text-2xl font-bold text-gray-800">
              Coffee chat
            </Dialog.Title>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close"
                className="flex size-8 items-center justify-center rounded text-gray-600 transition-colors duration-200 hover:text-brand-500"
              >
                <span aria-hidden className="text-xl leading-none">
                  ×
                </span>
              </button>
            </Dialog.Close>
          </div>
          <Dialog.Description className="sr-only">
            Request a coffee chat with Husan in Tashkent.
          </Dialog.Description>
          <div className="min-h-0 overflow-y-auto px-6 pb-6">
            <CoffeeForm />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
