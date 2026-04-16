import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Calendar, Package, Image, FileText } from 'lucide-react';

interface Project {
  id: number;
  productName: string;
  status: string;
  imagesRequested: number;
  imagesDelivered: number;
  createdAt: string;
  projectMonth: string;
  productAsin?: string;
  briefNotes?: string;
}

interface Props {
  project: Project;
  onViewProject: (id: number) => void;
}

const statusConfig = {
  awaiting_assets: { label: 'Awaiting Assets', color: 'bg-keplo-accent/20 text-keplo-accent border-keplo-accent/30' },
  brief_creation: { label: 'Brief Creation', color: 'bg-blue-400/20 text-blue-400 border-blue-400/30' },
  in_design: { label: 'In Design', color: 'bg-purple-400/20 text-purple-400 border-purple-400/30' },
  client_review: { label: 'Review', color: 'bg-orange-400/20 text-orange-400 border-orange-400/30' },
  delivered: { label: 'Delivered', color: 'bg-green-400/20 text-green-400 border-green-400/30' },
};

export default function ProjectCard({ project, onViewProject }: Props) {
  const status = statusConfig[project.status as keyof typeof statusConfig] || 
    { label: project.status, color: 'bg-surface-bright/20 text-on-surface-variant border-surface-bright/30' };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  return (
    <Card className="hover:shadow-lg transition-all duration-200 border border-surface-bright/30 bg-gradient-to-br from-black/40 to-gray-900/40 backdrop-blur-sm rounded-xl">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start gap-3">
          <div className="flex-1 min-w-0">
            <CardTitle className="text-lg font-semibold text-white truncate">
              {project.productName}
            </CardTitle>
            {project.productAsin && (
              <p className="text-sm text-on-surface-variant font-mono">ASIN: {project.productAsin}</p>
            )}
          </div>
          <Badge className={`${status.color} font-medium px-2 py-1 text-xs border`}>
            {status.label}
          </Badge>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="flex items-center gap-2 text-sm">
            <Image className="w-4 h-4 text-on-surface-variant" />
            <span className="text-on-surface-variant">
              <span className="font-medium text-white">{project.imagesDelivered}</span>
              <span className="text-muted-foreground">/{project.imagesRequested}</span>
            </span>
          </div>
          
          <div className="flex items-center gap-2 text-sm">
            <Calendar className="w-4 h-4 text-on-surface-variant" />
            <span className="text-on-surface-variant">{formatDate(project.createdAt)}</span>
          </div>
        </div>

        {project.briefNotes && (
          <div className="flex items-start gap-2">
            <FileText className="w-4 h-4 text-on-surface-variant mt-0.5 flex-shrink-0" />
            <p className="text-sm text-on-surface-variant line-clamp-2">{project.briefNotes}</p>
          </div>
        )}

        <div className="pt-2 border-t border-surface-bright/30">
          <Button 
            onClick={() => onViewProject(project.id)}
            variant="outline"
            size="sm"
            className="w-full border-surface-bright/30 hover:bg-surface-low/50 hover:border-surface-bright/40 text-white"
          >
            <Package className="w-4 h-4 mr-2" />
            View Project
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}