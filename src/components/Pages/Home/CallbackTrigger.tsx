import { Button } from "@/components/ui/button";
import { useModalStore } from "@/stores/callModal";

export const CallbackTrigger = () => {
  const { openWith } = useModalStore();

  return (
    <div className="flex gap-3">
      <Button
        className="flex-1 md:flex-none md:w-[300px] text-center text-base md:text-lg px-4 py-2 md:px-8 md:py-4 bg-denim-300 hover:bg-denim-300/80"
        size="lg"
        onClick={openWith}
      >
        Заказать звонок
      </Button>
      <Button
        asChild
        variant="outline"
        className="flex-1 md:flex-none md:w-[200px] text-center text-base md:text-lg px-4 py-2 md:px-8 md:py-4 bg-black/30 backdrop-blur-sm text-white border-white hover:bg-white/10 hover:text-white"
        size="lg"
      >
        <a href="/cars/">Автопарк</a>
      </Button>
    </div>
  );
};
