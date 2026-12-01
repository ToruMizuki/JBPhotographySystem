import { ButtonLink, Page, PageHeader } from "../components/ui";
import { usePageTitle } from "../lib/hooks";

export default function NotFound() {
  usePageTitle("Page not found");
  return (
    <Page narrow>
      <PageHeader title="Page not found" intro="That address does not match any page on this site." />
      <ButtonLink to="/">Go to the home page</ButtonLink>
    </Page>
  );
}
