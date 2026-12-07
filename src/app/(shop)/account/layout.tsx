import AccountNav from "@/components/account/AccountNav";
import { ACCOUNT_LINKS } from "@/utils/sampleData";

/* Customer account area: side navigation plus the current account page */
export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return (
    <div className="mx-auto grid w-full max-w-360 gap-8 px-5 pt-8 pb-24 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-14 lg:px-10 lg:pt-14 xl:grid-cols-[17rem_minmax(0,1fr)]">
      <aside className="min-w-0 lg:self-start">
        <AccountNav links={ACCOUNT_LINKS} />
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
