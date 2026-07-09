import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui';

export default function GenericModule({ title }: { title: string }) {
  return (
    <div className="w-full h-[60vh] flex flex-col items-center justify-center">
      <Card className="max-w-md w-full text-center">
        <CardHeader>
          <CardTitle className="text-xl">{title}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-neutral-400">
            This module is currently connected to the persistent data store but advanced UI features are still in development for this specific section. Please use Leads, Customers, Jobs, Estimates, Invoices, and Reports for full functionality.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
