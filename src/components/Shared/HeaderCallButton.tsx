import { Phone } from "lucide-react";
import { useModalStore } from "@/stores/callModal";

export const HeaderCallButton = () => {
  const { openWith } = useModalStore();

  return (
    <button
      type="button"
      onClick={openWith}
      aria-label="Заказать звонок"
      title="Заказать звонок"
      className="hidden md:grid place-items-center size-10 shrink-0 rounded-full bg-denim-300 text-white transition-colors duration-300 hover:bg-denim-300/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
    >
      <Phone size={18} />
    </button>
  );
};
