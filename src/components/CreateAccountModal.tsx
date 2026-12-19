import { Modal } from "./ui";
import { AccountCreateForm } from "./AccountCreateForm";
import type { AccountsStore } from "../lib/accounts";
import type { Messages } from "../i18n";

interface CreateAccountModalProps {
  open: boolean;
  onClose: () => void;
  messages: Messages;
  existingUsernames: string[];
  onCreated: (
    store: AccountsStore,
    newAccountId: string,
    skinDataUrl: string | null,
  ) => void;
}

/** Modal para añadir una cuenta nueva sin repetir la animación de bienvenida. */
export function CreateAccountModal({
  open,
  onClose,
  messages,
  existingUsernames,
  onCreated,
}: CreateAccountModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={messages.accounts.createTitle}
      description={messages.accounts.createDescription}
      closeLabel={messages.common.close}
      size="md"
    >
      <AccountCreateForm
        messages={messages}
        existingUsernames={existingUsernames}
        compact
        onCreated={(store, id, skinDataUrl) => {
          onCreated(store, id, skinDataUrl);
          onClose();
        }}
      />
    </Modal>
  );
}