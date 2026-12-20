import { Category } from '@/data/questions'
import type { PremiumId } from '@/data/premium'
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg'
import { colors } from './theme'

const ink = colors.ink
const cream = colors.cream

export function Spark({ size = 38 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox='0 0 40 40'>
      {[0, 45, 90, 135].map((angle) => (
        <Rect
          key={angle}
          x={16}
          y={0}
          width={8}
          height={40}
          rx={4}
          fill={colors.peach}
          transform={`rotate(${angle + 12} 20 20)`}
        />
      ))}
    </Svg>
  )
}

function Star({
  x,
  y,
  size,
  color = cream,
}: {
  x: number
  y: number
  size: number
  color?: string
}) {
  return (
    <Path
      transform={`translate(${x} ${y}) scale(${size / 20})`}
      d='M0 -12 Q1 -1 10 0 Q1 1 0 12 Q-1 1 -10 0 Q-1 -1 0 -12'
      fill={color}
    />
  )
}

function Smile() {
  return (
    <G fill={ink}>
      <Ellipse cx={-13} cy={-6} rx={4} ry={10} />
      <Ellipse cx={13} cy={-6} rx={4} ry={10} />
      <Path
        d='M-19 10 Q0 36 19 10 M-22 12 L-16 8 M16 8 L22 12'
        stroke={ink}
        strokeWidth={3.5}
        strokeLinecap='round'
        fill='none'
      />
    </G>
  )
}

const rays = Array.from({ length: 28 }, (_, i) => {
  const angle = (Math.PI * i) / 14
  const radius = i % 2 ? 55 : 76
  return [100 + Math.cos(angle) * radius, 91 + Math.sin(angle) * radius]
})

export type Cover = Category | PremiumId

function Illustration({ id }: { id: Cover }) {
  switch (id) {
    case 'first-date':
      return (
        <G transform='rotate(-12 100 90)'>
          <G stroke={ink} strokeWidth={3.5} strokeLinejoin='round'>
            <Path d='M28 66 L100 14 L172 66 V149 H28Z' fill='#ED754F' />
            <Rect x={47} y={38} width={106} height={95} rx={10} fill={cream} />
            <Path d='M100 92 C48 59 90 40 100 60 C113 39 150 61 100 92Z' fill='#FF5476' />
            <Path d='M28 66 L100 111 L172 66 V149 H28Z' fill='#FFA589' />
            <Path d='M28 149 L92 99 Q100 93 108 99 L172 149Z' fill='#FFCA90' />
          </G>
        </G>
      )
    case 'couples':
      return (
        <G>
          <Path d='M87 134 C-33 69 44 3 82 48 C110 1 176 51 87 134Z' fill='#FF7390' stroke={ink} strokeWidth={3.5} />
          <Path d='M116 156 C19 84 96 40 122 83 C168 44 220 122 116 156Z' fill='#FFE585' stroke={ink} strokeWidth={3.5} />
          <G transform='translate(125 107) rotate(10) scale(.7)'><Smile /></G>
          <Path d='M41 69 Q42 47 59 49' fill='none' stroke={cream} strokeWidth={7} strokeLinecap='round' />
        </G>
      )
    case 'party-night':
      return (
        <G transform='rotate(12 100 90)'>
          <G stroke={ink} strokeWidth={3}>
            <Path d='M100 4 V33' />
            <Circle cx={100} cy={95} r={62} fill='#BCA0FF' />
            <Ellipse cx={100} cy={95} rx={33} ry={62} fill='#E2CCFF' />
            <Path d='M38 95 H162 M100 33 V157 M47 64 Q100 80 153 64 M47 126 Q100 110 153 126' fill='none' />
          </G>
          <Star x={128} y={61} size={56} />
          <Star x={55} y={116} size={36} color='#FFE477' />
          <Star x={165} y={116} size={20} color={ink} />
        </G>
      )
    case 'after-dark':
      return (
        <G>
          <Path d='M123 20 C22 -3 5 148 99 159 Q153 166 171 105 C96 142 55 42 123 20Z' fill='#704A99' stroke={ink} strokeWidth={3.5} />
          <Path d='M51 88 Q60 98 68 86 M69 115 Q77 125 86 116' fill='none' stroke={cream} strokeWidth={4} strokeLinecap='round' />
          <Star x={136} y={63} size={55} color='#FFE586' />
          <Star x={107} y={84} size={16} color={ink} />
        </G>
      )
    case 'icebreakers':
      return (
        <G transform='rotate(-13 100 90)'>
          <Path
            d={`M${rays.join(' L')} Z`}
            fill='#FF8544'
            stroke='#FF8544'
            strokeWidth={8}
            strokeLinejoin='round'
          />
          <Circle cx={100} cy={91} r={51} fill='#FFE058' stroke={ink} strokeWidth={3} />
          <G transform='translate(100 90)'>
            <Smile />
          </G>
          <Ellipse cx={68} cy={99} rx={9} ry={5} fill='#FF9961' />
          <Ellipse cx={132} cy={99} rx={9} ry={5} fill='#FF9961' />
        </G>
      )
    case 'deep':
      return (
        <G>
          <Path
            d='M118 22 C37 5 1 113 73 150 C117 173 164 146 174 104 C110 129 74 59 118 22Z'
            fill='#634190'
            stroke={ink}
            strokeWidth={3}
            strokeLinejoin='round'
          />
          <Path
            d='M54 77 Q63 89 73 79 M83 88 Q88 100 101 94 M58 101 Q68 124 86 112'
            stroke={cream}
            strokeWidth={3.5}
            strokeLinecap='round'
            fill='none'
          />
          <Star x={137} y={64} size={48} color='#FFE66F' />
          <Star x={166} y={77} size={14} />
          <Star x={115} y={130} size={15} />
          <Circle cx={73} cy={53} r={3} fill={cream} />
          <Circle cx={97} cy={139} r={2} fill={cream} />
        </G>
      )
    case 'wouldyourather':
      return (
        <G stroke={ink} strokeWidth={3.5} strokeLinejoin='round'>
          <Path d='M44 97 C-2 64 42 3 98 29 C146 51 115 109 66 102 L34 116Z' fill='#FF724B' />
          <Path
            d='M59 58 C54 38 88 34 85 54 Q84 61 74 69'
            stroke={cream}
            strokeWidth={8}
            fill='none'
            strokeLinecap='round'
          />
          <Circle cx={78} cy={82} r={4.5} fill={cream} stroke='none' />
          <Path
            d='M158 140 L167 161 L132 147 C72 146 67 86 111 70 C170 49 201 114 158 140Z'
            fill='#FFF2CC'
          />
          <G transform='translate(134 109) rotate(12) scale(.8)' stroke='none'>
            <Smile />
          </G>
        </G>
      )
    case 'truthordare':
      return (
        <G transform='rotate(10 100 94)'>
          <Path
            d='M86 10 Q141 34 134 85 Q150 74 150 56 C207 145 121 184 69 155 Q20 130 45 74 Q52 99 68 93 C50 59 101 47 86 10Z'
            fill='#F24725'
            stroke={ink}
            strokeWidth={3}
            strokeLinejoin='round'
          />
          <Path
            d='M100 58 C119 94 157 113 126 146 Q107 164 82 150 Q63 140 64 112 Q84 111 100 58'
            fill='#FFD449'
          />
          <G transform='translate(103 121) scale(.78)'>
            <Smile />
          </G>
        </G>
      )
    case 'erotic':
      return (
        <G stroke={ink} strokeLinejoin='round' strokeWidth={3.5}>
          <Path d='M59 113 Q109 90 114 24 Q151 62 136 120' strokeWidth={6} fill='none' />
          <Path d='M114 24 Q80 8 57 47 Q94 53 114 24Z' fill='#58996C' />
          <Circle cx={62} cy={119} r={37} fill='#EA2854' />
          <Circle cx={137} cy={111} r={37} fill='#C51B48' />
          <Path
            d='M40 118 Q41 107 52 102 M115 109 Q117 97 128 94'
            stroke={cream}
            strokeWidth={7}
            fill='none'
            strokeLinecap='round'
          />
          <Path
            d='M151 115 C141 96 121 120 151 135 C181 120 161 96 151 115'
            fill='#FF9FBC'
            stroke='none'
          />
        </G>
      )
  }
}

export function Artwork({ id, size }: { id: Cover; size: number }) {
  return (
    <Svg width={size} height={size * 0.9} viewBox='0 0 200 180'>
      <Illustration id={id} />
      <Star x={26} y={32} size={23} />
      <Star x={176} y={40} size={17} color={ink} />
      <Star x={28} y={147} size={14} color={ink} />
      <Star x={174} y={149} size={21} />
    </Svg>
  )
}
