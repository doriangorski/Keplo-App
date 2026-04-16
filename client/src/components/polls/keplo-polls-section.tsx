import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ArrowRight,
  Trophy,
  Sparkles,
  Lock
} from "lucide-react";
import { Link } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { useState } from "react";
import { ForumBetaDialog } from "@/components/forum/forum-beta-dialog";

interface KeploPollsSectionProps {
  userId: string;
}

export function KeploPollsSection({ userId }: KeploPollsSectionProps) {
  // Component disabled - return null to render nothing
  return null;
}