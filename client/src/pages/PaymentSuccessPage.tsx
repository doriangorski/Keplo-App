import { useEffect, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle, Home, CreditCard, ArrowRight } from 'lucide-react';

export default function PaymentSuccessPage() {
  const [location] = useLocation();
  const [paymentDetails, setPaymentDetails] = useState({
    sessionId: '',
    amount: '',
    credits: '',
    customerEmail: ''
  });

  useEffect(() => {
    // Extract payment details from URL parameters
    const urlParams = new URLSearchParams(window.location.search);
    const sessionId = urlParams.get('session_id') || '';
    const amount = urlParams.get('amount') || '';
    const credits = urlParams.get('credits') || '';
    const email = urlParams.get('email') || '';

    setPaymentDetails({
      sessionId,
      amount,
      credits,
      customerEmail: email
    });
  }, []);

  return (
    <div className="min-h-screen" style={{background: 'var(--keplo-bg-primary)'}}>
      {/* Header */}
      <div className="border-b" style={{borderColor: 'var(--keplo-muted-tags)', backgroundColor: 'var(--keplo-card-bg)'}}>
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center space-x-4">
            <Link href="/" className="text-purple-400 hover:text-purple-300 transition-colors">
              <Home className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-purple-400">Payment Successful</h1>
              <p className="text-sm keplo-text-secondary">Your purchase has been completed successfully</p>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-12 max-w-2xl">
        <div className="space-y-8">
          {/* Success Message */}
          <div className="text-center">
            <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-12 h-12 text-green-400" />
            </div>
            <h2 className="text-3xl font-bold text-white mb-4">Payment Successful!</h2>
            <p className="text-purple-300 text-lg">
              Thank you for your purchase. Your credits have been added to your account.
            </p>
          </div>

          {/* Payment Details Card */}
          <Card className="border-purple-400/30 bg-black/50">
            <CardHeader>
              <CardTitle className="text-purple-400 flex items-center space-x-2">
                <CreditCard className="w-5 h-5" />
                <span>Purchase Details</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {paymentDetails.credits && (
                <div className="flex justify-between items-center py-3 border-b border-purple-400/20">
                  <span className="text-purple-300">Analysis Credits</span>
                  <span className="text-white font-semibold text-lg">{paymentDetails.credits}</span>
                </div>
              )}
              
              {paymentDetails.amount && (
                <div className="flex justify-between items-center py-3 border-b border-purple-400/20">
                  <span className="text-purple-300">Amount Paid</span>
                  <span className="text-white font-semibold">${paymentDetails.amount}</span>
                </div>
              )}
              
              {paymentDetails.customerEmail && (
                <div className="flex justify-between items-center py-3 border-b border-purple-400/20">
                  <span className="text-purple-300">Email</span>
                  <span className="text-white">{paymentDetails.customerEmail}</span>
                </div>
              )}
              
              {paymentDetails.sessionId && (
                <div className="flex justify-between items-center py-3">
                  <span className="text-purple-300">Transaction ID</span>
                  <span className="text-white text-sm font-mono">{paymentDetails.sessionId.slice(-12)}</span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Next Steps */}
          <Card className="border-purple-400/30 bg-black/50">
            <CardHeader>
              <CardTitle className="text-purple-400">What's Next?</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-purple-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-white text-xs font-bold">1</span>
                  </div>
                  <div>
                    <h4 className="text-white font-medium">Credits Added</h4>
                    <p className="text-purple-300 text-sm">Your analysis credits have been automatically added to your account.</p>
                  </div>
                </div>
                
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-purple-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-white text-xs font-bold">2</span>
                  </div>
                  <div>
                    <h4 className="text-white font-medium">Start Analyzing</h4>
                    <p className="text-purple-300 text-sm">You can now analyze Amazon products using your new credits.</p>
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-purple-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-white text-xs font-bold">3</span>
                  </div>
                  <div>
                    <h4 className="text-white font-medium">Receipt Sent</h4>
                    <p className="text-purple-300 text-sm">A receipt has been sent to your email address for your records.</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/">
              <div
                className="flex items-center justify-center space-x-2 px-6 py-3 rounded-lg transition-all cursor-pointer"
                style={{
                  backgroundColor: '#9333ea',
                  color: 'white'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#7c3aed';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = '#9333ea';
                }}
                role="button"
                tabIndex={0}
              >
                <Home className="w-4 h-4" />
                <span>Return to Dashboard</span>
              </div>
            </Link>

            <Link href="/analysis">
              <div
                className="flex items-center justify-center space-x-2 px-6 py-3 rounded-lg border-2 transition-all cursor-pointer"
                style={{
                  borderColor: '#9333ea',
                  color: '#9333ea',
                  backgroundColor: 'transparent'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#9333ea';
                  e.currentTarget.style.color = 'white';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'transparent';
                  e.currentTarget.style.color = '#9333ea';
                }}
                role="button"
                tabIndex={0}
              >
                <span>Start Analysis</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </Link>
          </div>

          {/* Support Information */}
          <div className="text-center pt-8 border-t border-purple-400/20">
            <p className="text-purple-300 text-sm mb-2">
              Need help or have questions about your purchase?
            </p>
            <p className="text-purple-400 text-sm">
              Contact us at <a href="mailto:support@keplo.com" className="underline hover:text-purple-300">support@keplo.com</a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}