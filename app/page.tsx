import { SiteHeader } from "@/components/site/site-header";
import { Hero } from "@/components/site/hero";
import { ServicesSection } from "@/components/site/services-section";
import { BookingForm } from "@/components/site/booking-form";
import { SiteFooter } from "@/components/site/site-footer";

import { getServicos } from "@/lib/barbearia";

export default async function Page() {
  const servicos = await getServicos();

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main>
        <Hero />
        <ServicesSection servicos={servicos} />
        <BookingForm servicos={servicos} />
      </main>
      <SiteFooter />
    </div>
  );
}