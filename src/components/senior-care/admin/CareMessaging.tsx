import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectLabel, SelectGroup, SelectSeparator } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { MessageSquare, Send, Mail, AlertCircle, Check, MessageCircle, Phone } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useSeniorRecipientsWithFamily } from '@/hooks/useSeniorRecipientsWithFamily';

interface Message {
  id: string;
  sender_id: string;
  recipient_id: string;
  subject: string;
  message: string;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  is_read: boolean;
  created_at: string;
  sender_profile?: {
    first_name?: string;
    last_name?: string;
    contact_email?: string;
  };
  recipient_profile?: {
    first_name?: string;
    last_name?: string;
    contact_email?: string;
  };
}

export const CareMessaging: React.FC = () => {
  const { toast } = useToast();
  const { user } = useAuth();
  const { recipients, loading: recipientsLoading } = useSeniorRecipientsWithFamily();
  const [selectedRecipient, setSelectedRecipient] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [priority, setPriority] = useState<'low' | 'normal' | 'high' | 'urgent'>('normal');
  const [deliveryMethods, setDeliveryMethods] = useState({
    inApp: true,
    email: false,
    sms: false,
    whatsapp: false,
  });
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchMessages();
  }, [user]);

  const fetchMessages = async () => {
    if (!user) return;

    try {
      setLoading(true);
      
      // Fetch messages
      const { data: messagesData, error: messagesError } = await supabase
        .from('care_messages')
        .select('*')
        .or(`sender_id.eq.${user.id},recipient_id.eq.${user.id}`)
        .order('created_at', { ascending: false })
        .limit(50);

      if (messagesError) throw messagesError;

      if (!messagesData || messagesData.length === 0) {
        setMessages([]);
        setLoading(false);
        return;
      }

      // Get unique user IDs
      const userIds = new Set<string>();
      messagesData.forEach(msg => {
        userIds.add(msg.sender_id);
        userIds.add(msg.recipient_id);
      });

      // Fetch profiles for all users
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, contact_email')
        .in('id', Array.from(userIds));

      if (profilesError) {
        console.error('Error fetching profiles:', profilesError);
      }

      // Merge the data
      const formattedMessages = messagesData.map((msg: any) => {
        const senderProfile = profilesData?.find(p => p.id === msg.sender_id);
        const recipientProfile = profilesData?.find(p => p.id === msg.recipient_id);
        
        return {
          ...msg,
          sender_profile: senderProfile || null,
          recipient_profile: recipientProfile || null,
        };
      });

      setMessages(formattedMessages as any);
    } catch (error: any) {
      console.error('Error fetching messages:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async () => {
    if (!user || !selectedRecipient || !subject || !message) {
      toast({
        title: 'Missing fields',
        description: 'Please fill in all required fields',
        variant: 'destructive',
      });
      return;
    }

    const selectedRecipientData = recipients.find(r => r.id === selectedRecipient);
    if (!selectedRecipientData) {
      toast({
        title: 'Error',
        description: 'Selected recipient not found',
        variant: 'destructive',
      });
      return;
    }

    // Check if at least one delivery method is selected
    if (!Object.values(deliveryMethods).some(v => v)) {
      toast({
        title: 'No delivery method',
        description: 'Please select at least one delivery method',
        variant: 'destructive',
      });
      return;
    }

    try {
      setSending(true);

      // Always save to database for in-app messages
      if (deliveryMethods.inApp) {
        const { error } = await supabase
          .from('care_messages')
          .insert({
            sender_id: user.id,
            recipient_id: selectedRecipient,
            subject,
            message,
            priority,
          });

        if (error) throw error;
      }

      // Send via external channels if selected
      if (deliveryMethods.email || deliveryMethods.sms || deliveryMethods.whatsapp) {
        const { error: externalError } = await supabase.functions.invoke('send-multi-channel-message', {
          body: {
            recipient: {
              name: selectedRecipientData.name,
              email: selectedRecipientData.email,
              phone: selectedRecipientData.phone,
            },
            message: {
              subject,
              content: message,
              priority,
            },
            channels: {
              email: deliveryMethods.email,
              sms: deliveryMethods.sms,
              whatsapp: deliveryMethods.whatsapp,
            },
          },
        });

        if (externalError) {
          console.error('Error sending external messages:', externalError);
          toast({
            title: 'Partial success',
            description: 'Message saved but some external channels failed. Check recipient contact details.',
            variant: 'default',
          });
        }
      }

      toast({
        title: 'Message sent',
        description: `Message sent successfully via ${Object.keys(deliveryMethods).filter(k => deliveryMethods[k as keyof typeof deliveryMethods]).join(', ')}`,
      });

      // Reset form
      setSelectedRecipient('');
      setSubject('');
      setMessage('');
      setPriority('normal');
      setDeliveryMethods({ inApp: true, email: false, sms: false, whatsapp: false });
      
      // Refresh messages
      fetchMessages();
    } catch (error: any) {
      toast({
        title: 'Error sending message',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setSending(false);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      case 'high': return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200';
      case 'normal': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'low': return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
      {/* Send Message */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Send className="h-5 w-5" />
            Send Message
          </CardTitle>
          <CardDescription>
            Send a message to seniors or family members
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Recipient</label>
            <Select 
              value={selectedRecipient} 
              onValueChange={setSelectedRecipient}
              disabled={recipientsLoading}
            >
              <SelectTrigger>
                <SelectValue placeholder={recipientsLoading ? "Loading..." : "Select recipient"} />
              </SelectTrigger>
              <SelectContent className="bg-popover z-50">
                {recipients.length === 0 ? (
                  <div className="px-2 py-4 text-sm text-muted-foreground text-center">
                    No recipients available
                  </div>
                ) : (
                  <>
                    {recipients.filter(r => r.type === 'senior').length > 0 && (
                      <SelectGroup>
                        <SelectLabel>Seniors</SelectLabel>
                        {recipients
                          .filter(r => r.type === 'senior')
                          .map((recipient) => (
                            <SelectItem key={recipient.id} value={recipient.id}>
                              {recipient.name} {recipient.email ? `(${recipient.email})` : ''}
                            </SelectItem>
                          ))}
                      </SelectGroup>
                    )}
                    {recipients.filter(r => r.type === 'family').length > 0 && (
                      <>
                        {recipients.filter(r => r.type === 'senior').length > 0 && <SelectSeparator />}
                        <SelectGroup>
                          <SelectLabel>Family Members</SelectLabel>
                          {recipients
                            .filter(r => r.type === 'family')
                            .map((recipient) => (
                              <SelectItem key={recipient.id} value={recipient.id}>
                                {recipient.name} ({recipient.relationship}) {recipient.email ? `- ${recipient.email}` : ''}
                              </SelectItem>
                            ))}
                        </SelectGroup>
                      </>
                    )}
                  </>
                )}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Delivery Method</label>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="inApp"
                  checked={deliveryMethods.inApp}
                  onCheckedChange={(checked) =>
                    setDeliveryMethods({ ...deliveryMethods, inApp: checked as boolean })
                  }
                />
                <label htmlFor="inApp" className="text-sm flex items-center gap-1 cursor-pointer">
                  <MessageCircle className="h-4 w-4" />
                  In-App
                </label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="email"
                  checked={deliveryMethods.email}
                  onCheckedChange={(checked) =>
                    setDeliveryMethods({ ...deliveryMethods, email: checked as boolean })
                  }
                />
                <label htmlFor="email" className="text-sm flex items-center gap-1 cursor-pointer">
                  <Mail className="h-4 w-4" />
                  Email
                </label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="sms"
                  checked={deliveryMethods.sms}
                  onCheckedChange={(checked) =>
                    setDeliveryMethods({ ...deliveryMethods, sms: checked as boolean })
                  }
                />
                <label htmlFor="sms" className="text-sm flex items-center gap-1 cursor-pointer">
                  <Phone className="h-4 w-4" />
                  SMS
                </label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="whatsapp"
                  checked={deliveryMethods.whatsapp}
                  onCheckedChange={(checked) =>
                    setDeliveryMethods({ ...deliveryMethods, whatsapp: checked as boolean })
                  }
                />
                <label htmlFor="whatsapp" className="text-sm flex items-center gap-1 cursor-pointer">
                  <MessageSquare className="h-4 w-4" />
                  WhatsApp
                </label>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Priority</label>
            <Select value={priority} onValueChange={(v: any) => setPriority(v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-popover z-50">
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="normal">Normal</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="urgent">Urgent</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Subject</label>
            <Input
              placeholder="Message subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Message</label>
            <Textarea
              placeholder="Type your message here..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={6}
            />
          </div>

          <Button
            onClick={handleSendMessage}
            disabled={sending || !selectedRecipient || !subject || !message}
            className="w-full"
          >
            {sending ? 'Sending...' : 'Send Message'}
          </Button>
        </CardContent>
      </Card>

      {/* Messages List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Recent Messages
          </CardTitle>
          <CardDescription>
            View sent and received messages
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading messages...</p>
          ) : messages.length === 0 ? (
            <p className="text-sm text-muted-foreground">No messages yet</p>
          ) : (
            <div className="space-y-3 max-h-[500px] overflow-y-auto">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`p-3 rounded-lg border ${
                    !msg.is_read && msg.recipient_id === user?.id
                      ? 'bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800'
                      : 'bg-card'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{msg.subject}</p>
                      <p className="text-xs text-muted-foreground">
                        {msg.sender_id === user?.id ? 'To: ' : 'From: '}
                        {msg.sender_id === user?.id
                          ? `${msg.recipient_profile?.first_name} ${msg.recipient_profile?.last_name}`
                          : `${msg.sender_profile?.first_name} ${msg.sender_profile?.last_name}`
                        }
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={getPriorityColor(msg.priority)}>
                        {msg.priority}
                      </Badge>
                      {!msg.is_read && msg.recipient_id === user?.id && (
                        <Badge variant="secondary">New</Badge>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground line-clamp-2">{msg.message}</p>
                  <p className="text-xs text-muted-foreground mt-2">
                    {new Date(msg.created_at).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
