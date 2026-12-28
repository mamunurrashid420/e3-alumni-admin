import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useApplicationsSummary } from '@/hooks/useApplicationsSummary';
import { usePaymentsSummary } from '@/hooks/usePaymentsSummary';
import { formatCurrency } from '@/lib/format';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { FileText } from 'lucide-react';

export function DashboardPage() {
  const [year, setYear] = useState<number | undefined>();
  const { summary, years: applicationYears, loading } = useApplicationsSummary(year);
  const { totalApprovedAmount, years: paymentYears, loading: incomeLoading } = usePaymentsSummary(year);
  const years = [...new Set([...applicationYears, ...paymentYears])].sort((a, b) => b - a);

  const stats = [
    {
      title: 'Total Applications',
      value: summary?.total ?? '—',
      description: 'All membership applications',
      loading,
    },
    {
      title: 'Pending',
      value: summary?.pending ?? '—',
      description: 'Awaiting review',
      loading,
    },
    {
      title: 'Approved',
      value: summary?.approved ?? '—',
      description: 'Successfully approved',
      loading,
    },
    {
      title: 'Rejected',
      value: summary?.rejected ?? '—',
      description: 'Rejected applications',
      loading,
    },
    {
      title: 'Collection',
      value: totalApprovedAmount != null ? formatCurrency(Number(totalApprovedAmount)) : '—',
      description: 'Total approved payments',
      loading: incomeLoading,
    },
  ];

  return (
    <div className="space-y-4 lg:space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl xl:text-3xl font-bold">Dashboard</h1>
          <p className="text-sm lg:text-base text-muted-foreground mt-1">Welcome to the Alumni Admin Dashboard</p>
        </div>
        <div className="w-full sm:w-72">
          <Select
            value={year ? String(year) : 'all'}
            onValueChange={(value) => setYear(value === 'all' ? undefined : Number(value))}
          >
            <SelectTrigger aria-label="Year">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All years</SelectItem>
              {years.map((option) => (
                <SelectItem key={option} value={String(option)}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground mt-1">
            By approval or rejection date; pending by apply date
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {stats.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl xl:text-xl 2xl:text-2xl font-bold tabular-nums whitespace-nowrap">
                {stat.loading ? '...' : stat.value}
              </div>
              <p className="text-xs text-muted-foreground mt-1">{stat.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Common tasks and shortcuts</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Navigate to <strong>Membership Applications</strong> to review and manage applications.
            </p>
            <Button asChild>
              <Link to="/applications">
                <FileText className="w-4 h-4 mr-2" />
                View All Applications
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
